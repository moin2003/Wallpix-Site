// Pure zero-dependency constants, types, and helpers (ZERO catalog.json import!)
// Safe for Cloudflare Workers SSR routes & middleware without pulling 11.6 MB into the Worker bundle.

export interface Wallpaper {
  id: string;
  title: string;
  slug: string;
  category: string;
  sourceCdn: string;
  isHotlink: boolean;
  views: number;
  downloads: number;
  aspectRatio: string;
  resolution?: string;
  colorName?: string;
  colorHex?: string;
  tags?: string[];
  screenTypes?: string[];
  dateAdded?: string;
}

export interface LuxuryColor {
  id: string;
  name: string;
  slug: string;
  hexPrimary: string;
  hexAccent: string;
  category: 'nature' | 'cyberpunk' | 'amoled' | 'space' | 'anime' | 'luxury';
  categoryLabel: string;
}

export interface ScreenTypeHub {
  slug: string;
  key: string;
  name: string;
  headline: string;
  title: string;
  description: string;
  icon: string;
  badge: string;
  targetRes: string;
  aspectRatio: string;
  count?: number;
}

export interface TagHubItem {
  name: string;
  slug: string;
  count: number;
  thumb?: string;
}

export const CATALOG_LASTMOD = '2026-12-28';
export const CATALOG_TOTAL = 16097;
export const MIN_INDEXABLE_TAG_COUNT = 15;
export const MAX_INDEXABLE_TAG_HUBS = 250;

export const SITEMAP_CATEGORY_BUCKETS = [
  '4k-ultra-hd',
  'all',
  'amoled-black',
  'animals',
  'anime',
  'cars-supercars',
  'cartoon',
  'celebrities',
  'city',
  'cyberpunk-neon',
  'fantasy',
  'food',
  'gaming',
  'holidays',
  'minimalist-abstract',
  'movies',
  'music',
  'nature-scenery',
  'space-cosmic',
  'sports',
  'superheroes',
  'tv-shows',
];

export const GENERIC_NOINDEX_TAGS = new Set([
  '4k', '8k', 'hd', 'uhd', 'ultra-hd', 'fhd', 'qhd', '2k', '1080p', '2160p',
  'desktop', 'phone', 'mobile', 'vertical', 'horizontal', '9-16', '16-9',
  'wallpaper', 'wallpapers', 'background', 'backgrounds', 'image', 'images',
  'photo', 'photos', 'curated', 'showcase', 'free', 'download', 'lossless',
  'curated-phone', 'iphone', 'samsung', 'android',
]);

export const SOURCE_NAME_TAGS = new Set([
  'wallpapercat',
  'forfun',
  'wallpaper-forfun',
  'alphacoders',
  'wallhaven',
  'unsplash',
  'pexels',
  'bing',
  'wallpaperflare',
  'hdqwalls',
  'peakpx',
  'wallpaperaccess',
  'wallpaperscraft',
  '4kwallpapers',
]);

export const LUXURY_COLOR_CATEGORIES = [
  { key: 'all', label: 'All Palettes', count: 26, icon: 'palette' },
  { key: 'nature', label: 'Nature & Earth', count: 5, icon: 'mountain' },
  { key: 'cyberpunk', label: 'Cyberpunk & Neon', count: 5, icon: 'zap' },
  { key: 'amoled', label: 'AMOLED Pitch Black', count: 4, icon: 'moon' },
  { key: 'space', label: 'Space & Cosmic', count: 4, icon: 'orbit' },
  { key: 'anime', label: 'Anime & Aesthetics', count: 4, icon: 'sparkles' },
  { key: 'luxury', label: 'Luxury & Supercars', count: 4, icon: 'crown' },
];

export const LUXURY_COLORS: LuxuryColor[] = [
  { id: 'forest-sage', name: 'Forest & Sage Green', slug: 'forest-sage', hexPrimary: '#1B4332', hexAccent: '#A7C957', category: 'nature', categoryLabel: 'Nature & Earth' },
  { id: 'sunset-gold', name: 'Sunset Gold & Alpine', slug: 'sunset-gold', hexPrimary: '#2B1D0C', hexAccent: '#F59E0B', category: 'nature', categoryLabel: 'Nature & Earth' },
  { id: 'emerald-canyon', name: 'Emerald Canyon & River', slug: 'emerald-canyon', hexPrimary: '#064E3B', hexAccent: '#10B981', category: 'nature', categoryLabel: 'Nature & Earth' },
  { id: 'autumn-amber', name: 'Autumn Amber & Pine', slug: 'autumn-amber', hexPrimary: '#451A03', hexAccent: '#D97706', category: 'nature', categoryLabel: 'Nature & Earth' },
  { id: 'nordic-fjord', name: 'Nordic Fjord & Glacial', slug: 'nordic-fjord', hexPrimary: '#0C2340', hexAccent: '#38BDF8', category: 'nature', categoryLabel: 'Nature & Earth' },
  { id: 'charcoal-teal', name: 'Charcoal & Neon Teal', slug: 'charcoal-teal', hexPrimary: '#1C1C1C', hexAccent: '#00C2CB', category: 'cyberpunk', categoryLabel: 'Cyberpunk & Neon' },
  { id: 'synthwave-pink', name: 'Synthwave Magenta & Cyan', slug: 'synthwave-pink', hexPrimary: '#2D006B', hexAccent: '#FF007F', category: 'cyberpunk', categoryLabel: 'Cyberpunk & Neon' },
  { id: 'tokyo-violet', name: 'Tokyo Night & Neon Violet', slug: 'tokyo-violet', hexPrimary: '#1E1035', hexAccent: '#A855F7', category: 'cyberpunk', categoryLabel: 'Cyberpunk & Neon' },
  { id: 'electric-lime', name: 'Electric Lime & Matrix', slug: 'electric-lime', hexPrimary: '#050801', hexAccent: '#C2FF06', category: 'cyberpunk', categoryLabel: 'Cyberpunk & Neon' },
  { id: 'cyber-amber', name: 'Cyber Amber & Streetlight', slug: 'cyber-amber', hexPrimary: '#1A1108', hexAccent: '#FBBF24', category: 'cyberpunk', categoryLabel: 'Cyberpunk & Neon' },
  { id: 'obsidian-void', name: 'Obsidian Void & Pure Black', slug: 'obsidian-void', hexPrimary: '#000000', hexAccent: '#22D3EE', category: 'amoled', categoryLabel: 'AMOLED Pitch Black' },
  { id: 'golden-particle', name: 'Golden Particle Wave', slug: 'golden-particle', hexPrimary: '#000000', hexAccent: '#F5D061', category: 'amoled', categoryLabel: 'AMOLED Pitch Black' },
  { id: 'minimal-monolith', name: 'Dark Monolith & Onyx', slug: 'minimal-monolith', hexPrimary: '#0A0A0A', hexAccent: '#E5E7EB', category: 'amoled', categoryLabel: 'AMOLED Pitch Black' },
  { id: 'luminous-ring', name: 'Neon Ring & Pure Void', slug: 'luminous-ring', hexPrimary: '#000000', hexAccent: '#34D399', category: 'amoled', categoryLabel: 'AMOLED Pitch Black' },
  { id: 'royal-purple', name: 'Cosmic Violet & Lilac', slug: 'royal-purple', hexPrimary: '#4B0082', hexAccent: '#E6D6FF', category: 'space', categoryLabel: 'Space & Cosmic' },
  { id: 'orion-nebula', name: 'Orion Nebula & Starlight', slug: 'orion-nebula', hexPrimary: '#1B0A2A', hexAccent: '#EC4899', category: 'space', categoryLabel: 'Space & Cosmic' },
  { id: 'deep-space', name: 'Deep Space & Pillars', slug: 'deep-space', hexPrimary: '#05070D', hexAccent: '#60A5FA', category: 'space', categoryLabel: 'Space & Cosmic' },
  { id: 'aurora-emerald', name: 'Aurora Borealis & Fjord Glow', slug: 'aurora-emerald', hexPrimary: '#021F17', hexAccent: '#4ADE80', category: 'space', categoryLabel: 'Space & Cosmic' },
  { id: 'midnight-pink', name: 'Midnight Blue & Hot Pink', slug: 'midnight-pink', hexPrimary: '#0B132B', hexAccent: '#FF2E88', category: 'anime', categoryLabel: 'Anime & Aesthetics' },
  { id: 'samurai-crimson', name: 'Sakura Mist & Samurai Crimson', slug: 'samurai-crimson', hexPrimary: '#2A0808', hexAccent: '#EF4444', category: 'anime', categoryLabel: 'Anime & Aesthetics' },
  { id: 'ghibli-meadow', name: 'Ghibli Lush Meadow & Sky', slug: 'ghibli-meadow', hexPrimary: '#14361C', hexAccent: '#86EFAC', category: 'anime', categoryLabel: 'Anime & Aesthetics' },
  { id: 'shinobi-gold', name: 'Shinobi Sage & Golden Moon', slug: 'shinobi-gold', hexPrimary: '#1A1505', hexAccent: '#EAB308', category: 'anime', categoryLabel: 'Anime & Aesthetics' },
  { id: 'golden-navy', name: 'Navy & Royal Gold', slug: 'navy-gold', hexPrimary: '#0D1B2A', hexAccent: '#F4B400', category: 'luxury', categoryLabel: 'Luxury & Supercars' },
  { id: 'rosso-corsa', name: 'Rosso Corsa & Speed Red', slug: 'rosso-corsa', hexPrimary: '#380505', hexAccent: '#DC2626', category: 'luxury', categoryLabel: 'Luxury & Supercars' },
  { id: 'stealth-matte', name: 'Stealth Matte Black & Cyber', slug: 'stealth-matte', hexPrimary: '#121212', hexAccent: '#F3F4F6', category: 'luxury', categoryLabel: 'Luxury & Supercars' },
  { id: 'liquid-chrome', name: 'Liquid Chrome & Mercury', slug: 'liquid-chrome', hexPrimary: '#1E242B', hexAccent: '#CBD5E1', category: 'luxury', categoryLabel: 'Luxury & Supercars' },
];

export const CATEGORIES = [
  { name: 'All Wallpapers', slug: 'all', icon: 'sparkles' },
  { name: '4K Ultra HD', slug: '4k-ultra-hd', icon: 'monitor' },
  { name: 'HD Wallpapers', slug: 'hd-wallpapers', icon: 'sparkles' },
  { name: 'Movies & TV', slug: 'movies', icon: 'film' },
  { name: 'TV Shows', slug: 'tv-shows', icon: 'tv' },
  { name: 'Anime & Manga', slug: 'anime', icon: 'anime' },
  { name: 'Gaming', slug: 'gaming', icon: 'gamepad' },
  { name: 'AMOLED Black', slug: 'amoled-black', icon: 'moon' },
  { name: 'Cyberpunk & Neon', slug: 'cyberpunk-neon', icon: 'zap' },
  { name: 'Nature & Scenery', slug: 'nature-scenery', icon: 'mountain' },
  { name: 'Minimalist & Abstract', slug: 'minimalist-abstract', icon: 'layers' },
  { name: 'Cars & Bikes', slug: 'cars-supercars', icon: 'gauge' },
  { name: 'Cartoons', slug: 'cartoon', icon: 'sparkles' },
  { name: 'Music & Artists', slug: 'music', icon: 'music' },
  { name: 'Space & Cosmic', slug: 'space-cosmic', icon: 'orbit' },
  { name: 'Dark Mode & Mystery', slug: 'dark-mode', icon: 'eye' },
  { name: 'Fantasy & Mythical', slug: 'fantasy', icon: 'wand' },
  { name: 'City & Architecture', slug: 'city', icon: 'building' },
  { name: 'Animals & Wildlife', slug: 'animals', icon: 'paw' },
  { name: 'Sports & Racing', slug: 'sports', icon: 'trophy' },
  { name: 'Celebrities', slug: 'celebrities', icon: 'star' },
  { name: 'Comics & Superheroes', slug: 'superheroes', icon: 'zap' },
  { name: 'Holidays & Festivals', slug: 'holidays', icon: 'sparkles' },
  { name: 'Food & Culinary', slug: 'food', icon: 'sparkles' },
  { name: 'AI Art', slug: 'ai-generated', icon: 'sparkles' },
];

export const CANONICAL_CATEGORY_MAP: Record<string, string> = {
  'all': 'all',
  'all-wallpapers': 'all',
  '4k-ultra-hd': '4k-ultra-hd',
  'hd-wallpapers': 'hd-wallpapers',
  'movies': 'movies',
  'movies-tv': 'movies',
  'movies-tv-shows': 'movies',
  'tv-shows': 'tv-shows',
  'tv-shows-series': 'tv-shows',
  'anime': 'anime',
  'anime-manga': 'anime',
  'anime-gaming': 'anime',
  'gaming': 'gaming',
  'amoled': 'amoled-black',
  'amoled-black': 'amoled-black',
  'amoled-dark-minimal': 'amoled-black',
  'cyberpunk': 'cyberpunk-neon',
  'cyberpunk-neon': 'cyberpunk-neon',
  'cyberpunk-sci-fi': 'cyberpunk-neon',
  'nature': 'nature-scenery',
  'nature-scenery': 'nature-scenery',
  'nature-landscapes': 'nature-scenery',
  'minimalist': 'minimalist-abstract',
  'minimalist-abstract': 'minimalist-abstract',
  'cars': 'cars-supercars',
  'cars-bikes': 'cars-supercars',
  'cars-supercars': 'cars-supercars',
  'cartoon': 'cartoon',
  'cartoons': 'cartoon',
  'cartoons-animation': 'cartoon',
  'music': 'music',
  'music-artists': 'music',
  'music-bands': 'music',
  'space': 'space-cosmic',
  'space-cosmic': 'space-cosmic',
  'space-sci-fi': 'space-cosmic',
  'dark-mode': 'dark-mode',
  'dark-mode-mystery': 'dark-mode',
  'fantasy': 'fantasy',
  'fantasy-mythical': 'fantasy',
  'city': 'city',
  'city-architecture': 'city',
  'animals': 'animals',
  'animals-wildlife': 'animals',
  'sports': 'sports',
  'sports-racing': 'sports',
  'sports-athletes': 'sports',
  'celebrities': 'celebrities',
  'celebrities-icons': 'celebrities',
  'celebrities-music': 'celebrities',
  'superhero': 'superheroes',
  'superheroes': 'superheroes',
  'comics': 'superheroes',
  'comics-superheroes': 'superheroes',
  'holidays': 'holidays',
  'holidays-festivals': 'holidays',
  'food': 'food',
  'food-culinary': 'food',
  'ai-generated': 'ai-generated',
  'ai-art': 'ai-generated',
};

export const RESOLUTIONS = [
  { name: 'Desktop 4K UHD', width: 3840, height: 2160, aspect: '16:9', popular: true },
  { name: 'Ultrawide 2K', width: 3440, height: 1440, aspect: '21:9', popular: false },
  { name: 'Desktop 2K QHD', width: 2560, height: 1440, aspect: '16:9', popular: false },
  { name: 'Desktop 1080p FHD', width: 1920, height: 1080, aspect: '16:9', popular: false },
  { name: 'Mobile (iPhone/Android)', width: 1080, height: 2400, aspect: '9:20', popular: true },
  { name: 'Tablet (iPad Pro)', width: 2048, height: 2732, aspect: '3:4', popular: false },
];

export const SCREEN_TYPES: ScreenTypeHub[] = [
  {
    slug: 'phone-wallpapers',
    key: 'phone-iphone',
    name: 'Phone & iPhone Wallpapers',
    headline: 'High-Res 4K Vertical Wallpapers for iPhone 16 Pro, Samsung Galaxy & Android',
    title: '4K Phone & Mobile Wallpapers (iPhone & Android AMOLED)',
    description: 'Explore ultra-HD 4K phone wallpapers custom formatted for iPhone 16 Pro, Samsung Galaxy, and all modern mobile displays with vibrant clarity.',
    icon: 'smartphone',
    badge: 'Mobile 9:19.5',
    targetRes: '1080 × 2400',
    aspectRatio: '9:19.5',
  },
  {
    slug: 'desktop-wallpapers',
    key: 'desktop-4k',
    name: 'Desktop & PC 4K Wallpapers',
    headline: 'Crisp 3840×2160 UHD Backgrounds for Windows 11, macOS Sequoia & 4K Monitors',
    title: '4K Desktop & PC Wallpapers (3840×2160 Ultra HD)',
    description: 'Download razor-sharp 4K UHD desktop wallpapers for Windows 11, Mac Studio, and 4K gaming monitors. Crafted for true high-DPI clarity.',
    icon: 'monitor',
    badge: 'Desktop 16:9',
    targetRes: '3840 × 2160',
    aspectRatio: '16:9',
  },
  {
    slug: 'dual-screen-wallpapers',
    key: 'dual-monitor',
    name: 'Dual Monitor & Multi-Display',
    headline: 'Superwide Panoramic 3840×1080 & 7680×2160 Wallpapers for Dual-Screen Setups',
    title: 'Best 4K Dual Monitor Wallpapers for Windows 11 / Mac',
    description: 'Curated panoramic dual-monitor wallpapers engineered to span seamlessly across two displays with zero bezel alignment distortion.',
    icon: 'screens',
    badge: 'Dual 32:9',
    targetRes: '7680 × 2160',
    aspectRatio: '32:9',
  },
  {
    slug: 'amoled-black',
    key: 'amoled-black',
    name: 'AMOLED Pure Black (OLED)',
    headline: 'True #000000 Pitch Black Wallpapers with Vibrant HDR Neon Highlights for OLED Displays',
    title: 'AMOLED Pure Black Wallpapers (True #000000 4K UHD)',
    description: 'Save battery and maximize infinite contrast with pure black #000000 AMOLED wallpapers with stunning luminous HDR accents.',
    icon: 'moon',
    badge: 'True OLED #000000',
    targetRes: '3840 × 2160',
    aspectRatio: 'Universal',
  },
  {
    slug: 'ultrawide-wallpapers',
    key: 'ultrawide',
    name: 'Ultrawide 21:9 & 32:9',
    headline: '3440×1440, 3840×1080 & 2560×1080 Ultrawide Wallpapers for Curved Monitors',
    title: 'Ultrawide Wallpapers — 3440×1440 & 21:9 Curved Monitor Picks',
    description: 'Browse verified ultrawide wallpapers including 3440×1440 (21:9), 3840×1080 (32:9), and 2560×1080 picks for curved gaming and workstation monitors.',
    icon: 'maximize',
    badge: 'Ultrawide 21:9',
    targetRes: '3440 × 1440',
    aspectRatio: '21:9',
  },
];

export function slugifyTag(tag: string): string {
  return tag
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function resolveCategorySlug(rawCategory?: string): string {
  if (!rawCategory) return 'all';
  const normalized = rawCategory
    .toLowerCase()
    .trim()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (CANONICAL_CATEGORY_MAP[normalized]) return CANONICAL_CATEGORY_MAP[normalized];
  const exact = CATEGORIES.find((c) => c.slug === normalized);
  return exact ? exact.slug : 'all';
}

export function isSourceNameTag(slug: string): boolean {
  return SOURCE_NAME_TAGS.has(slugifyTag(slug));
}

export function isIndexableTag(tag: { slug: string; count: number }): boolean {
  if (!tag || !tag.slug) return false;
  if (tag.count < MIN_INDEXABLE_TAG_COUNT) return false;
  if (isSourceNameTag(tag.slug)) return false;
  if (GENERIC_NOINDEX_TAGS.has(slugifyTag(tag.slug))) return false;
  return true;
}

export function decodeBasicHtmlEntities(raw: string): string {
  return String(raw || '')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

export function cleanWallpaperTitle(raw: string): string {
  let t = decodeBasicHtmlEntities(raw).replace(/\s+/g, ' ').trim();
  const strippedLead = t.replace(/^(?:desktop|phone|mobile)\s+(?:4k|8k|hd|uhd)\s+/i, '').trim();
  if (strippedLead.length >= 6) t = strippedLead;
  t = t.replace(/(?:\s*[-–—|:]\s*)?(?:\.{2,}|…)\s*$/, '').trim();
  t = t.replace(/\s*[-–—|:]\s*$/, '').trim();
  t = t.replace(/\s*\(\s*4k\s*(?:uhd)?\s*wallpaper\s*\)\s*$/i, '').trim();
  return t || 'Untitled Wallpaper';
}

export function buildWallpaperSeoDescription(
  wp: Wallpaper,
  width: string,
  height: string
): string {
  const title = cleanWallpaperTitle(wp.title);
  const wNum = parseInt(width, 10) || 3840;
  const hNum = parseInt(height, 10) || 2160;
  const orientation = hNum > wNum ? 'portrait' : wNum > hNum * 2 ? 'ultrawide' : 'landscape';
  const ratio = wp.aspectRatio || (orientation === 'portrait' ? '9:16' : '16:9');
  const screenSet = new Set(wp.screenTypes || []);
  const bestScreens: string[] = [];
  if (orientation === 'portrait' || screenSet.has('phone-iphone') || screenSet.has('mobile') || screenSet.has('phone')) {
    bestScreens.push('phones (iPhone & Android)');
  }
  if (screenSet.has('ultrawide') || screenSet.has('dual-monitor') || orientation === 'ultrawide') {
    bestScreens.push('ultrawide & dual-monitor setups');
  }
  if (orientation !== 'portrait' || screenSet.has('desktop-4k') || screenSet.has('laptop')) {
    bestScreens.push('desktop & laptop displays');
  }
  const screenText = bestScreens.length > 0 ? bestScreens.slice(0, 2).join(' and ') : 'desktop and mobile screens';

  const specificTags = (wp.tags || [])
    .map((t) => t.trim())
    .filter((t) => {
      const s = slugifyTag(t);
      return s && !isSourceNameTag(s) && !['4k', '8k', 'hd', 'uhd', 'ultra-hd', 'desktop', 'phone', 'mobile', 'vertical', 'horizontal', '9-16', '16-9', 'wallpaper', 'wallpapers', 'curated', 'showcase'].includes(s);
    })
    .slice(0, 3);

  const palette = wp.colorName
    ? `${wp.colorName}${wp.colorHex ? ` (${wp.colorHex})` : ''}`
    : wp.colorHex || '';
  const categoryLabel = wp.category || 'Wallpaper';
  const tagClause = specificTags.length > 0 ? ` tagged with ${specificTags.join(', ')}` : '';
  const paletteClause = palette ? ` Its dominant color mood sits in ${palette}.` : '';

  return `${title} is a ${width}×${height} (${ratio} ${orientation}) ${categoryLabel.toLowerCase()} wallpaper${tagClause}.${paletteClause} Framed cleanly for ${screenText}, it belongs to the ${categoryLabel} collection and downloads free without watermarks or sign-up.`;
}
