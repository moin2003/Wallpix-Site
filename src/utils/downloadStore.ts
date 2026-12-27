import { getRuntimeEnv } from './blogStore';

export interface DownloadStatRow {
  slug: string;
  count: number;
}

const memoryCounts = new Map<string, number>();

function getKv(locals?: any): any {
  const env = getRuntimeEnv(locals);
  return env?.WALPIX_BLOG_KV || null;
}

export async function recordWallpaperDownload(slug: string, locals?: any): Promise<number> {
  const cleanSlug = String(slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
  if (!cleanSlug) return 0;

  const kv = getKv(locals);
  if (kv && typeof kv.get === 'function' && typeof kv.put === 'function') {
    const key = `dl:count:${cleanSlug}`;
    const raw = await kv.get(key);
    const next = (raw ? parseInt(raw, 10) || 0 : 0) + 1;
    await kv.put(key, String(next));

    // Track total aggregate downloads
    const totalRaw = await kv.get('dl:total');
    const nextTotal = (totalRaw ? parseInt(totalRaw, 10) || 0 : 0) + 1;
    await kv.put('dl:total', String(nextTotal));

    // Keep index of slugs that have real download events (only rewrite when new slug appears)
    if (next === 1) {
      const idxRaw = await kv.get('dl:index');
      const slugs: string[] = idxRaw ? JSON.parse(idxRaw) : [];
      if (!slugs.includes(cleanSlug)) {
        slugs.push(cleanSlug);
        await kv.put('dl:index', JSON.stringify(slugs));
      }
    }
    return next;
  }

  const next = (memoryCounts.get(cleanSlug) || 0) + 1;
  memoryCounts.set(cleanSlug, next);
  return next;
}

export async function getWallpaperDownloadCount(slug: string, locals?: any): Promise<number> {
  const cleanSlug = String(slug || '').trim().toLowerCase();
  if (!cleanSlug) return 0;

  const kv = getKv(locals);
  if (kv && typeof kv.get === 'function') {
    const raw = await kv.get(`dl:count:${cleanSlug}`);
    return raw ? parseInt(raw, 10) || 0 : 0;
  }
  return memoryCounts.get(cleanSlug) || 0;
}

export async function getAllDownloadStats(
  locals?: any
): Promise<{ totalDownloads: number; rows: DownloadStatRow[] }> {
  const kv = getKv(locals);
  if (kv && typeof kv.get === 'function') {
    const idxRaw = await kv.get('dl:index');
    const slugs: string[] = idxRaw ? JSON.parse(idxRaw) : [];
    const totalRaw = await kv.get('dl:total');
    const counts = await Promise.all(
      slugs.map(async (s) => {
        const raw = await kv.get(`dl:count:${s}`);
        return { slug: s, count: raw ? parseInt(raw, 10) || 0 : 0 };
      })
    );
    const rows = counts
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);
    const computedTotal = rows.reduce((sum, r) => sum + r.count, 0);
    return {
      totalDownloads: totalRaw ? Math.max(parseInt(totalRaw, 10) || 0, computedTotal) : computedTotal,
      rows,
    };
  }

  const rows = Array.from(memoryCounts.entries())
    .map(([slug, count]) => ({ slug, count }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count);
  return {
    totalDownloads: rows.reduce((sum, r) => sum + r.count, 0),
    rows,
  };
}
