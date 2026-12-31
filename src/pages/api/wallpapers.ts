import type { APIRoute } from 'astro';
import type { Wallpaper } from '../../data/constants';
import { loadStaticJson } from '../../utils/assetLoader';

export const prerender = false;

export const GET: APIRoute = async ({ url, locals }) => {
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
  const limit = Math.min(Math.max(12, parseInt(url.searchParams.get('limit') || '36', 10)), 72);
  const category = (url.searchParams.get('category') || 'all').toLowerCase().trim();
  const format = (url.searchParams.get('format') || 'all').toLowerCase().trim();
  const search = (url.searchParams.get('search') || url.searchParams.get('q') || '').toLowerCase().trim();
  const sort = (url.searchParams.get('sort') || 'recent').toLowerCase().trim();

  // Fast path: load tiny precomputed feed preset (~138 KB) instead of 11.6 MB catalog
  let pool: Wallpaper[] = [];
  if (search) {
    const full = (await loadStaticJson<Wallpaper[]>('/data/catalog.json', locals)) || [];
    pool = full;
  } else if (format === 'phone' || format === 'mobile') {
    pool = (await loadStaticJson<Wallpaper[]>('/data/idx/api/phone.json', locals)) || [];
  } else if (format === 'desktop') {
    pool = (await loadStaticJson<Wallpaper[]>('/data/idx/api/desktop.json', locals)) || [];
  } else if (format === 'dual') {
    pool = (await loadStaticJson<Wallpaper[]>('/data/idx/api/dual.json', locals)) || [];
  } else if (category && category !== 'all') {
    const catFile = category.replace(/[^a-z0-9-]+/g, '-');
    const catData = await loadStaticJson<{ items: Wallpaper[]; similar: Wallpaper[] }>(`/data/idx/c/${catFile}.json`, locals);
    pool = catData ? [...catData.items, ...catData.similar] : (await loadStaticJson<Wallpaper[]>('/data/idx/api/all.json', locals)) || [];
  } else {
    pool = (await loadStaticJson<Wallpaper[]>('/data/idx/api/all.json', locals)) || [];
  }

  let filtered = pool;

  if (category && category !== 'all' && search) {
    filtered = filtered.filter((w) => {
      const cCat = (w.category || '').toLowerCase();
      const cTitle = (w.title || '').toLowerCase();
      const cTags = (w.tags || []).map((t) => t.toLowerCase());
      return cCat.includes(category) || cTitle.includes(category) || cTags.includes(category);
    });
  }

  if (search) {
    const tokens = search.split(/\s+/).filter(Boolean);
    filtered = filtered.filter((w) => {
      const text = ((w.title || '') + ' ' + (w.category || '') + ' ' + (w.tags || []).join(' ')).toLowerCase();
      return tokens.every((t) => text.includes(t));
    });
  }

  if (sort === 'downloads') {
    filtered = [...filtered].sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
  } else if (sort === 'popular') {
    filtered = [...filtered].sort((a, b) => (b.views || 0) - (a.views || 0));
  } else if (sort === 'oldest') {
    filtered = [...filtered].reverse();
  }

  const total = filtered.length;
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  const items = filtered.slice(startIndex, endIndex);

  return new Response(
    JSON.stringify({
      page,
      limit,
      total,
      hasMore: endIndex < total,
      items,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
        'Cloudflare-CDN-Cache-Control': 'public, max-age=86400, stale-while-revalidate=86400',
        'CDN-Cache-Control': 'public, max-age=86400, stale-while-revalidate=86400',
        'Access-Control-Allow-Origin': '*',
      },
    }
  );
};
