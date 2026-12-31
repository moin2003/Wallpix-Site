export const prerender = false;
import type { APIRoute } from 'astro';
import { loadWallpaperEntry } from '../../../utils/assetLoader';
import { getRuntimeEnv } from '../../../utils/blogStore';
import { getAllDownloadStats } from '../../../utils/downloadStore';

function timingSafeMatch(provided: string, expected: string): boolean {
  const enc = new TextEncoder();
  const a = enc.encode(provided);
  const b = enc.encode(expected);
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function csvEscape(v: string | number): string {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const GET: APIRoute = async ({ request, url, locals }) => {
  const env = getRuntimeEnv(locals);
  const expectedKey = typeof env.BLOG_PUBLISH_API_KEY === 'string' ? env.BLOG_PUBLISH_API_KEY.trim() : '';

  if (!expectedKey) {
    return new Response(
      JSON.stringify({ success: false, error: 'BLOG_PUBLISH_API_KEY is not configured' }),
      { status: 500, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }
    );
  }

  const authHeader = (request.headers.get('authorization') || '').trim();
  const providedKey = /^Bearer\s+/i.test(authHeader) ? authHeader.replace(/^Bearer\s+/i, '').trim() : authHeader;

  if (!providedKey || !timingSafeMatch(providedKey, expectedKey)) {
    return new Response(
      JSON.stringify({ success: false, error: 'Unauthorized: valid Authorization Bearer key required' }),
      { status: 401, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }
    );
  }

  const limitParam = parseInt(url.searchParams.get('limit') || '100', 10);
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 1000) : 100;
  const format = (url.searchParams.get('format') || 'json').toLowerCase();

  const { totalDownloads, rows } = await getAllDownloadStats(locals);
  const enriched = await Promise.all(
    rows.slice(0, limit).map(async (r) => {
      const entry = await loadWallpaperEntry(r.slug, locals);
      const wp = entry?.w;
      return {
        slug: r.slug,
        title: wp?.title || r.slug,
        category: wp?.category || '',
        resolution: wp?.resolution || '',
        downloads: r.count,
        url: `https://www.walpix.site/wallpapers/${r.slug}`,
      };
    })
  );

  if (format === 'csv') {
    const lines = [
      'slug,title,category,resolution,downloads,url',
      ...enriched.map((r) =>
        [r.slug, r.title, r.category, r.resolution, r.downloads, r.url].map(csvEscape).join(',')
      ),
    ];
    return new Response(lines.join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="walpix-download-stats.csv"',
        'Cache-Control': 'no-store',
      },
    });
  }

  return new Response(
    JSON.stringify(
      {
        success: true,
        updatedAt: new Date().toISOString(),
        totalDownloads,
        trackedWallpapers: rows.length,
        top: enriched,
      },
      null,
      2
    ),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
};
