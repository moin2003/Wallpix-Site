/**
 * Build-time compact index generator for Walpix 4K.
 * Splits public/data/catalog.json (11.6 MB) into tiny static JSON shards under public/data/idx/
 * so Cloudflare Workers SSR routes stay < 1 MB with ~1ms CPU time (eliminates Error 1102).
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('public/data/idx');
const CATALOG_PATH = path.resolve('public/data/catalog.json');

const MIN_INDEXABLE_TAG_COUNT = 15;
const MAX_INDEXABLE_TAG_HUBS = 250;
const SOURCE_NAME_TAGS = new Set([
  'wallpapercat', 'forfun', 'wallpaper-forfun', 'alphacoders', 'wallhaven',
  'unsplash', 'pexels', 'bing', 'wallpaperflare', 'hdqwalls', 'peakpx',
  'wallpaperaccess', 'wallpaperscraft', '4kwallpapers',
]);
const GENERIC_NOINDEX_TAGS = new Set([
  '4k', '8k', 'hd', 'uhd', 'ultra-hd', 'fhd', 'qhd', '2k', '1080p', '2160p',
  'desktop', 'phone', 'mobile', 'vertical', 'horizontal', '9-16', '16-9',
  'wallpaper', 'wallpapers', 'background', 'backgrounds', 'image', 'images',
  'photo', 'photos', 'curated', 'showcase', 'free', 'download', 'lossless',
  'curated-phone', 'iphone', 'samsung', 'android',
]);
const SIMILARITY_STOP_TAGS = new Set([
  'desktop', 'phone', 'mobile', '4k', '8k', 'hd', 'uhd', 'ultra-hd', 'ultra',
  '1080p', 'wallpaper', 'wallpapers', 'background', 'backgrounds',
  'free', 'download', 'curated', 'lossless', 'vertical', 'horizontal', 'amoled',
  'minimal', 'wallpapercat', 'aesthetic', 'and', 'the', 'photo', 'image', 'cool',
]);
const GENERIC_FILTER_TAGS = new Set([
  'desktop', 'phone', 'mobile', '4k', '8k', 'hd', 'uhd', 'ultra-hd', '1080p',
  'wallpaper', 'wallpapers', 'background', 'backgrounds', 'image', 'images',
  'photo', 'photos', 'anime', 'manga', 'aesthetic', 'dark', 'oled', 'free',
  'download', 'curated', 'lossless', 'vertical', 'horizontal', 'amoled', 'minimal',
]);

const CANONICAL_CATEGORY_MAP = {
  'all': 'all', 'all-wallpapers': 'all', '4k-ultra-hd': '4k-ultra-hd', 'hd-wallpapers': 'hd-wallpapers',
  'movies': 'movies', 'movies-tv': 'movies', 'movies-tv-shows': 'movies',
  'tv-shows': 'tv-shows', 'tv-shows-series': 'tv-shows',
  'anime': 'anime', 'anime-manga': 'anime', 'anime-gaming': 'anime',
  'gaming': 'gaming',
  'amoled': 'amoled-black', 'amoled-black': 'amoled-black', 'amoled-dark-minimal': 'amoled-black',
  'cyberpunk': 'cyberpunk-neon', 'cyberpunk-neon': 'cyberpunk-neon', 'cyberpunk-sci-fi': 'cyberpunk-neon',
  'nature': 'nature-scenery', 'nature-scenery': 'nature-scenery', 'nature-landscapes': 'nature-scenery',
  'minimalist': 'minimalist-abstract', 'minimalist-abstract': 'minimalist-abstract',
  'cars': 'cars-supercars', 'cars-bikes': 'cars-supercars', 'cars-supercars': 'cars-supercars',
  'cartoon': 'cartoon', 'cartoons': 'cartoon', 'cartoons-animation': 'cartoon',
  'music': 'music', 'music-artists': 'music', 'music-bands': 'music',
  'space': 'space-cosmic', 'space-cosmic': 'space-cosmic', 'space-sci-fi': 'space-cosmic',
  'dark-mode': 'dark-mode', 'dark-mode-mystery': 'dark-mode',
  'fantasy': 'fantasy', 'fantasy-mythical': 'fantasy',
  'city': 'city', 'city-architecture': 'city',
  'animals': 'animals', 'animals-wildlife': 'animals',
  'sports': 'sports', 'sports-racing': 'sports', 'sports-athletes': 'sports',
  'celebrities': 'celebrities', 'celebrities-icons': 'celebrities', 'celebrities-music': 'celebrities',
  'superhero': 'superheroes', 'superheroes': 'superheroes', 'comics': 'superheroes', 'comics-superheroes': 'superheroes',
  'holidays': 'holidays', 'holidays-festivals': 'holidays',
  'food': 'food', 'food-culinary': 'food',
  'ai-generated': 'ai-generated', 'ai-art': 'ai-generated',
};

const CATEGORY_SLUGS = new Set([
  'all', '4k-ultra-hd', 'hd-wallpapers', 'movies', 'tv-shows', 'anime', 'gaming',
  'amoled-black', 'cyberpunk-neon', 'nature-scenery', 'minimalist-abstract',
  'cars-supercars', 'cartoon', 'music', 'space-cosmic', 'dark-mode', 'fantasy',
  'city', 'animals', 'sports', 'celebrities', 'superheroes', 'holidays', 'food', 'ai-generated',
]);

function slugifyTag(tag) {
  return String(tag || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function resolveCategorySlug(rawCategory) {
  if (!rawCategory) return 'all';
  const normalized = String(rawCategory).toLowerCase().trim().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (CANONICAL_CATEGORY_MAP[normalized]) return CANONICAL_CATEGORY_MAP[normalized];
  return CATEGORY_SLUGS.has(normalized) ? normalized : 'all';
}

function shardHash(str, buckets) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h % buckets).toString(16).padStart(2, '0');
}

function compact(w) {
  return {
    id: w.id,
    title: w.title,
    slug: w.slug,
    category: w.category,
    sourceCdn: w.sourceCdn,
    isHotlink: w.isHotlink,
    views: w.views || 0,
    downloads: w.downloads || 0,
    aspectRatio: w.aspectRatio,
    resolution: w.resolution,
    colorName: w.colorName,
    colorHex: w.colorHex,
    tags: w.tags || [],
    screenTypes: w.screenTypes || [],
  };
}

function cardCompact(w) {
  return {
    id: w.id,
    title: w.title,
    slug: w.slug,
    category: w.category,
    sourceCdn: w.sourceCdn,
    isHotlink: w.isHotlink,
    views: w.views || 0,
    downloads: w.downloads || 0,
    aspectRatio: w.aspectRatio,
    resolution: w.resolution,
    colorHex: w.colorHex,
    screenTypes: w.screenTypes || [],
  };
}

function isQuality(w) {
  const t = (w.title || '').trim().toLowerCase();
  const banned = new Set(['anime', 'iphone', 'cool', 'onyx', 'car', 'nature', 'phone', 'goth', 'sand', 'gradient', 'island', 'logo']);
  return !banned.has(t) && t.length >= 3;
}

function normalizeTitle(t) {
  return String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24);
}

function score(w) {
  let s = (w.views || 0) * 0.1 + (w.downloads || 0) * 0.2;
  const res = w.resolution || '';
  if (res.includes('3840') || res.includes('4K') || res.includes('2160')) s += 50000;
  if (res.includes('2560') || res.includes('1440') || res.includes('2880') || res.includes('3120')) s += 25000;
  const t = (w.title || '').toLowerCase();
  if (/spider[-\s]?man|miles morales|peter parker|iron spider|spiderverse|spider-verse/i.test(t)) s += 40000;
  if (/naruto|sasuke|gojo|luffy|zoro|demon slayer|eren|titan|goku|jujutsu|tanjiro|tokyo ghoul|bleach|one punch/i.test(t)) s += 35000;
  if (/porsche|lamborghini|ferrari|mclaren|bugatti|supercar/i.test(t)) s += 30000;
  if (/amoled|pitch black|black diamond/i.test(t)) s += 25000;
  if (/nebula|galaxy|astronaut|cosmos|guardians of the galaxy/i.test(t)) s += 25000;
  return s;
}

function isAspect(w, type) {
  const a = w.aspectRatio || '';
  const is916 = a === '9:16' || a.includes('9:16') || a.includes('vertical');
  if (type === 'phone') return is916;
  return !is916 && !a.includes('32:9');
}

const curatedBuckets = [
  { test: (w) => /(spider[-\s]?man|miles morales|peter parker|iron spider|spiderverse|venom|batman|iron man)/i.test(w.title) },
  { test: (w) => (w.category === 'Anime & Manga' || /naruto|sasuke|gojo|luffy|zoro|demon slayer|eren|titan|goku|jujutsu|tanjiro|tokyo ghoul|bleach|one punch/i.test(w.title)) && !/(spider[-\s]?man|batman|iron man|venom)/i.test(w.title) },
  { test: (w) => (w.category === 'AMOLED Black' || /amoled|pitch black|dark matte/i.test(w.title)) && !/(spider[-\s]?man|batman|venom)/i.test(w.title) },
  { test: (w) => w.category === 'Minimalist & Abstract' || /abstract|minimal|3d render|fluid/i.test(w.title) },
  { test: (w) => w.category === 'Space & Cosmic' || /space|cosmic|galaxy|nebula|astronaut/i.test(w.title) },
  { test: (w) => (w.category === 'Cyberpunk & Neon' || /cyberpunk|neon|synthwave/i.test(w.title)) && !/spider/i.test(w.title) },
  { test: (w) => w.category === 'Gaming' || /gaming|gta|witcher|elden ring|god of war|sonic|zelda/i.test(w.title) },
  { test: (w) => w.category === 'Cars & Bikes' || /supercar|porsche|lamborghini|ferrari|bmw|audi|mercedes|mclaren/i.test(w.title) },
  { test: (w) => (w.category === 'Nature & Landscapes' || w.category === 'Nature & Scenery' || /aurora|mountain|landscape|forest/i.test(w.title)) && w.category !== 'Anime & Manga' },
  { test: (w) => w.category === 'Fantasy & Mythical' || /fantasy|mythical|dragon/i.test(w.title) },
];

function buildCuratedShowcase(items, type, targetCount = 96) {
  const pool = items.filter((w) => isAspect(w, type) && isQuality(w));
  const bucketPools = curatedBuckets.map((b) => ({
    matched: pool.filter((w) => b.test(w)).sort((a, b2) => score(b2) - score(a)),
    idx: 0,
  }));
  const result = [];
  const seenSlugs = new Set();
  const seenTitles = new Set();
  while (result.length < targetCount) {
    let added = false;
    for (const b of bucketPools) {
      if (result.length >= targetCount) break;
      while (b.idx < b.matched.length) {
        const item = b.matched[b.idx++];
        const norm = normalizeTitle(item.title);
        if (!seenSlugs.has(item.slug) && !seenTitles.has(norm)) {
          seenSlugs.add(item.slug);
          seenTitles.add(norm);
          result.push(cardCompact(item));
          added = true;
          break;
        }
      }
    }
    if (!added) break;
  }
  return result;
}

function getDiverse(items, maxTotal) {
  const byCat = {};
  for (const it of items) {
    const c = it.category || 'other';
    (byCat[c] ||= []).push(it);
  }
  const cats = Object.keys(byCat);
  const res = [];
  let i = 0;
  while (res.length < maxTotal) {
    let added = false;
    for (const c of cats) {
      if (byCat[c][i]) {
        res.push(cardCompact(byCat[c][i]));
        added = true;
        if (res.length >= maxTotal) break;
      }
    }
    if (!added) break;
    i++;
  }
  return res;
}

function ensureDir(d) {
  fs.mkdirSync(d, { recursive: true });
}

function writeJson(rel, data) {
  const full = path.join(OUT_DIR, rel);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, JSON.stringify(data), 'utf8');
}

// Reset output dir
fs.rmSync(OUT_DIR, { recursive: true, force: true });
ensureDir(OUT_DIR);

const raw = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'));
const wallpapers = raw.filter((w) => w.sourceCdn && w.sourceCdn.startsWith('http') && !w.sourceCdn.includes('mockup'));

console.log(`[build-indexes] Indexing ${wallpapers.length} wallpapers into compact static shards...`);

// Build category and tag maps
const byCat = new Map();
const byTag = new Map();
const tagDisplay = new Map();

for (const w of wallpapers) {
  const catSlug = resolveCategorySlug(w.category);
  if (!byCat.has(catSlug)) byCat.set(catSlug, []);
  byCat.get(catSlug).push(w);

  const seenInWp = new Set();
  for (const rawTag of w.tags || []) {
    const trimmed = String(rawTag || '').trim();
    if (!trimmed) continue;
    const slug = slugifyTag(trimmed);
    if (!slug || seenInWp.has(slug)) continue;
    seenInWp.add(slug);
    if (!byTag.has(slug)) byTag.set(slug, []);
    byTag.get(slug).push(w);
    if (!tagDisplay.has(slug)) {
      tagDisplay.set(slug, trimmed.split(/[-_\s]+/).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' '));
    }
  }
}

// 1. home.json
writeJson('home.json', {
  totalCount: wallpapers.length,
  desktopCurated: buildCuratedShowcase(wallpapers, 'desktop', 96),
  mobileCurated: buildCuratedShowcase(wallpapers, 'phone', 96),
});

// 2. gallery.json
const deskPool = wallpapers.filter((w) => w.aspectRatio === '16:9' && isQuality(w));
const mobPool = wallpapers.filter((w) => (w.aspectRatio === '9:16' || w.aspectRatio === 'vertical') && isQuality(w)).sort((a, b) => score(b) - score(a));
const dualPool = wallpapers.filter((w) => (w.aspectRatio || '').includes('32:9') || (w.screenTypes || []).includes('dual-monitor') || (w.screenTypes || []).includes('ultrawide')).slice(0, 36).map(cardCompact);
writeJson('gallery.json', {
  totalCount: wallpapers.length,
  desktop: getDiverse(deskPool, 96),
  phone: getDiverse(mobPool, 96),
  dual: dualPool,
});

// 3. blog-related.json (extract slugs & categories from src/data/blogPosts.ts)
const blogSrc = fs.readFileSync(path.resolve('src/data/blogPosts.ts'), 'utf8');
const blogRelated = {};
const postBlocks = blogSrc.split(/\n  \{\s*\n\s*slug:\s*'/);
for (let i = 1; i < postBlocks.length; i++) {
  const b = postBlocks[i];
  const slug = b.slice(0, b.indexOf("'"));
  const catM = b.match(/category:\s*'([^']+)'/);
  const cat = catM ? catM[1].toLowerCase() : '';
  const relM = b.match(/relatedWallpaperSlugs:\s*\[([^\]]*)\]/);
  const relSlugs = relM ? [...relM[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];
  const relSet = new Set(relSlugs);
  const matched = wallpapers.filter((w) => relSet.has(w.slug) || (cat && (w.category || '').toLowerCase().includes(cat))).slice(0, 3).map(cardCompact);
  blogRelated[slug] = matched;
}
blogRelated.__default = wallpapers.slice(0, 3).map(cardCompact);
writeJson('blog-related.json', blogRelated);

// 4. cat-fallback/<catSlug>.json (all categories + compact sibling subTopics from taxonomyData.json)
const taxPath = path.resolve('src/data/taxonomyData.json');
const taxCats = fs.existsSync(taxPath) ? JSON.parse(fs.readFileSync(taxPath, 'utf8')) : [];
const subTopicsByCat = new Map();
if (Array.isArray(taxCats)) {
  for (const tc of taxCats) {
    const cs = resolveCategorySlug(tc.slug || tc.id || tc.name);
    const list = (tc.subTopics || []).slice(0, 20).map((s) => ({
      name: s.name,
      slug: s.slug,
      count: s.count || '24',
      cover: s.cover || '',
    }));
    subTopicsByCat.set(cs, list);
  }
}
for (const [catSlug, items] of byCat) {
  writeJson(`c/${catSlug}.json`, {
    count: items.length,
    items: items.slice(0, 36).map(cardCompact),
    similar: items.slice(36, 44).map(cardCompact),
    subTopics: subTopicsByCat.get(catSlug) || [],
  });
}

// 5. Compute top-250 indexable tag slugs (matching src/data/constants.ts)
const allTagsSorted = Array.from(byTag.entries())
  .map(([slug, list]) => ({ slug, name: tagDisplay.get(slug) || slug, count: list.length }))
  .sort((a, b) => b.count - a.count);

const topIndexableSlugs = new Set(
  allTagsSorted
    .filter((t) => t.count >= MIN_INDEXABLE_TAG_COUNT && !SOURCE_NAME_TAGS.has(t.slug) && !GENERIC_NOINDEX_TAGS.has(t.slug) && !CATEGORY_SLUGS.has(t.slug))
    .slice(0, MAX_INDEXABLE_TAG_HUBS)
    .map((t) => t.slug)
);

// 6. Wallpaper shards: public/data/idx/w/<00..ff>.json (256 shards)
const wBuckets = Array.from({ length: 256 }, () => ({}));
const catSimilarCache = new Map();
for (let i = 0; i < wallpapers.length; i++) {
  const w = wallpapers[i];
  const prev = wallpapers[(i - 1 + wallpapers.length) % wallpapers.length];
  const next = wallpapers[(i + 1) % wallpapers.length];
  const catSlug = resolveCategorySlug(w.category);
  const pool = byCat.get(catSlug) || wallpapers;

  // Fast similar picker (same category, prefers shared non-stop tags, up to 8 unique)
  const wTags = new Set((w.tags || []).map(slugifyTag).filter((t) => t && !SIMILARITY_STOP_TAGS.has(t)));
  const similar = [];
  const seen = new Set([w.slug]);
  const seenImg = new Set([w.sourceCdn]);
  if (wTags.size > 0 && pool.length < 2500) {
    for (const c of pool) {
      if (similar.length >= 8) break;
      if (seen.has(c.slug) || seenImg.has(c.sourceCdn)) continue;
      if ((c.tags || []).some((t) => wTags.has(slugifyTag(t)))) {
        seen.add(c.slug);
        seenImg.add(c.sourceCdn);
        similar.push(cardCompact(c));
      }
    }
  }
  if (similar.length < 8) {
    const startOffset = (i * 7) % pool.length;
    for (let k = 0; k < pool.length && similar.length < 8; k++) {
      const c = pool[(startOffset + k) % pool.length];
      if (seen.has(c.slug) || seenImg.has(c.sourceCdn)) continue;
      seen.add(c.slug);
      seenImg.add(c.sourceCdn);
      similar.push(cardCompact(c));
    }
  }

  const bIdx = parseInt(shardHash(w.slug, 256), 16);
  wBuckets[bIdx][w.slug] = {
    w: compact(w),
    prev: { slug: prev.slug, title: prev.title, sourceCdn: prev.sourceCdn },
    next: { slug: next.slug, title: next.title, sourceCdn: next.sourceCdn },
    similar,
  };
}
void catSimilarCache;
for (let i = 0; i < 256; i++) {
  writeJson(`w/${i.toString(16).padStart(2, '0')}.json`, wBuckets[i]);
}

// 7. Tag shards: public/data/idx/t/<00..7f>.json (128 shards)
const globalFallbackTags = allTagsSorted
  .filter((t) => !GENERIC_FILTER_TAGS.has(t.slug) && !SOURCE_NAME_TAGS.has(t.slug))
  .slice(0, 24)
  .map((t) => ({ name: t.name, slug: t.slug, count: t.count, thumb: byTag.get(t.slug)?.[0]?.sourceCdn || '' }));

const tBuckets = Array.from({ length: 128 }, () => ({}));
for (const [slug, list] of byTag) {
  const coMap = new Map();
  for (const w of list.slice(0, 60)) {
    for (const rt of w.tags || []) {
      const rs = slugifyTag(rt);
      if (rs && rs !== slug && !GENERIC_FILTER_TAGS.has(rs) && !SOURCE_NAME_TAGS.has(rs)) {
        coMap.set(rs, (coMap.get(rs) || 0) + 1);
      }
    }
  }
  const relList = Array.from(coMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(([rs]) => ({
      name: tagDisplay.get(rs) || rs,
      slug: rs,
      count: byTag.get(rs)?.length || 0,
      thumb: byTag.get(rs)?.[0]?.sourceCdn || '',
    }));
  const seenRel = new Set(relList.map((r) => r.slug));
  for (const gf of globalFallbackTags) {
    if (relList.length >= 18) break;
    if (gf.slug !== slug && !seenRel.has(gf.slug)) {
      seenRel.add(gf.slug);
      relList.push(gf);
    }
  }

  const bIdx = parseInt(shardHash(slug, 128), 16);
  tBuckets[bIdx][slug] = {
    name: tagDisplay.get(slug) || slug,
    slug,
    count: list.length,
    isIndexable: topIndexableSlugs.has(slug),
    items: list.slice(0, 36).map(cardCompact),
    similar: list.slice(36, 44).map(cardCompact),
    relatedTags: relList.slice(0, 18),
  };
}
for (let i = 0; i < 128; i++) {
  writeJson(`t/${i.toString(16).padStart(2, '0')}.json`, tBuckets[i]);
}

// 8. API feed presets (fast pagination without parsing 11.6 MB catalog!)
const deskFeed = wallpapers.filter((w) => w.aspectRatio === '16:9' || (!w.aspectRatio?.includes('9:16') && !w.aspectRatio?.includes('vertical')));
const mobFeed = wallpapers.filter((w) => w.aspectRatio === '9:16' || w.aspectRatio === 'vertical');
const dualFeed = wallpapers.filter((w) => (w.aspectRatio || '').includes('32:9') || (w.screenTypes || []).includes('dual-monitor') || (w.screenTypes || []).includes('ultrawide'));
writeJson('api/all.json', wallpapers.slice(0, 360).map(cardCompact));
writeJson('api/desktop.json', deskFeed.filter(isQuality).sort((a, b) => score(b) - score(a)).slice(0, 360).map(cardCompact));
writeJson('api/phone.json', mobFeed.filter(isQuality).sort((a, b) => score(b) - score(a)).slice(0, 360).map(cardCompact));
writeJson('api/dual.json', dualFeed.slice(0, 360).map(cardCompact));

console.log(`[build-indexes] Done: 256 w-shards, 128 t-shards, ${byCat.size} cat fallbacks, ${topIndexableSlugs.size} indexable tags.`);
