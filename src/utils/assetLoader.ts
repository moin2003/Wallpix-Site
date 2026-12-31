import type { Wallpaper, TagHubItem } from '../data/constants';

export interface WallpaperShardEntry {
  w: Wallpaper;
  prev: { slug: string; title: string; sourceCdn: string };
  next: { slug: string; title: string; sourceCdn: string };
  similar: Wallpaper[];
}

export interface TagShardEntry {
  name: string;
  slug: string;
  count: number;
  isIndexable: boolean;
  items: Wallpaper[];
  similar: Wallpaper[];
  relatedTags: (TagHubItem & { thumb: string })[];
}

// Deterministic FNV-1a 32-bit hash matching scripts/build-indexes.mjs verbatim
export function shardHash(str: string, buckets: number): string {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const n = h % buckets;
  return n.toString(16).padStart(2, '0');
}

// Tiny bounded LRU cache (max 24 small JSON shards in memory per isolate)
const LRU_MAX = 24;
const jsonCache = new Map<string, any>();

function cacheSet(key: string, val: any) {
  if (jsonCache.has(key)) jsonCache.delete(key);
  jsonCache.set(key, val);
  if (jsonCache.size > LRU_MAX) {
    const oldest = jsonCache.keys().next().value;
    if (oldest !== undefined) jsonCache.delete(oldest);
  }
}

export async function loadStaticJson<T = any>(
  assetPath: string,
  locals?: any,
  fallbackOrigin?: string
): Promise<T | null> {
  const cached = jsonCache.get(assetPath);
  if (cached !== undefined) {
    cacheSet(assetPath, cached);
    return cached as T;
  }

  // 1. Cloudflare Workers in-datacenter ASSETS binding (0ms external network, 0 Worker bundle bloat)
  const assets = locals?.runtime?.env?.ASSETS;
  if (assets && typeof assets.fetch === 'function') {
    try {
      const res = await assets.fetch(new Request(`https://assets.local${assetPath}`));
      if (res.ok) {
        const data = (await res.json()) as T;
        cacheSet(assetPath, data);
        return data;
      }
      return null;
    } catch {
      return null;
    }
  }

  // 2. Fallback for local dev/preview (pure fetch against request origin — zero Node builtins)
  if (fallbackOrigin) {
    try {
      const res = await fetch(`${fallbackOrigin}${assetPath}`);
      if (res.ok) {
        const data = (await res.json()) as T;
        cacheSet(assetPath, data);
        return data;
      }
    } catch {}
  }

  return null;
}

export async function loadWallpaperEntry(slug: string, locals?: any, fallbackOrigin?: string): Promise<WallpaperShardEntry | null> {
  if (!slug) return null;
  const h = shardHash(slug, 256);
  const shard = await loadStaticJson<Record<string, WallpaperShardEntry>>(`/data/idx/w/${h}.json`, locals, fallbackOrigin);
  return shard ? shard[slug] || null : null;
}

export async function loadTagEntry(tagSlug: string, locals?: any, fallbackOrigin?: string): Promise<TagShardEntry | null> {
  if (!tagSlug) return null;
  const norm = tagSlug.toLowerCase().trim();
  const h = shardHash(norm, 128);
  const shard = await loadStaticJson<Record<string, TagShardEntry>>(`/data/idx/t/${h}.json`, locals, fallbackOrigin);
  return shard ? shard[norm] || null : null;
}

export async function loadCategoryFallback(catSlug: string, locals?: any, fallbackOrigin?: string): Promise<{ items: Wallpaper[]; similar: Wallpaper[]; subTopics?: { name: string; slug: string; count: string; cover?: string }[] } | null> {
  const safe = (catSlug || 'all').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  return loadStaticJson(`/data/idx/c/${safe}.json`, locals, fallbackOrigin);
}
