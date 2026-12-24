export const prerender = true;
import type { APIRoute } from 'astro';
import {
  CATEGORIES,
  LUXURY_COLORS,
  CATALOG_LASTMOD,
  MIN_INDEXABLE_TAG_COUNT,
  getLiveSubTopicCount,
  isSourceNameTag,
} from '../data/wallpapers';
import { MAIN_CATEGORIES } from '../data/taxonomy';

export const GET: APIRoute = async () => {
  const siteUrl = 'https://www.walpix.site';
  const seen = new Set<string>();
  const urls: string[] = [];

  const pushUnique = (path: string) => {
    if (!seen.has(path)) {
      seen.add(path);
      urls.push(path);
    }
  };

  // Primary category hubs
  CATEGORIES.forEach((cat) => pushUnique(`/category/${cat.slug}`));
  MAIN_CATEGORIES.forEach((cat) => pushUnique(`/category/${cat.slug}`));

  // Color hubs
  LUXURY_COLORS.forEach((c) => pushUnique(`/color/${c.slug}`));

  // Strong sub-hub pages (>= 20 live wallpapers, excluding source-name tags)
  const subHubs: { path: string; count: number }[] = [];
  for (const cat of MAIN_CATEGORIES) {
    const catSlug = cat.slug || cat.id;
    for (const sub of cat.subTopics || []) {
      if (!sub.slug || isSourceNameTag(sub.slug)) continue;
      const liveCount = getLiveSubTopicCount(sub.slug);
      if (liveCount >= MIN_INDEXABLE_TAG_COUNT) {
        subHubs.push({ path: `/category/${catSlug}/${sub.slug}`, count: liveCount });
      }
    }
  }
  subHubs
    .sort((a, b) => b.count - a.count)
    .slice(0, 150)
    .forEach((h) => pushUnique(h.path));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (path) => `  <url>
    <loc>${siteUrl}${path}</loc>
    <lastmod>${CATALOG_LASTMOD}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
