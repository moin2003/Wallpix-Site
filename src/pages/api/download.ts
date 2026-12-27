import type { APIRoute } from 'astro';
import { wallpapers } from '../../data/wallpapers';
import { recordWallpaperDownload } from '../../utils/downloadStore';

export const prerender = false;

const urlToSlugMap = new Map<string, string>();
for (const w of wallpapers) {
  if (w.sourceCdn && w.slug) {
    urlToSlugMap.set(w.sourceCdn.trim(), w.slug);
  }
}

export const GET: APIRoute = async ({ request, locals }) => {
  const urlObj = new URL(request.url);
  const targetUrl = urlObj.searchParams.get('url');
  const requestedSlug = (urlObj.searchParams.get('slug') || '').trim();
  let filename = urlObj.searchParams.get('filename') || 'walpix-wallpaper-4k.jpg';

  // Sanitize filename
  filename = filename.replace(/[^a-zA-Z0-9_\-\.]/g, '_');
  if (!filename.toLowerCase().endsWith('.jpg') && !filename.toLowerCase().endsWith('.png') && !filename.toLowerCase().endsWith('.webp')) {
    filename += '.jpg';
  }

  if (!targetUrl || (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://'))) {
    return new Response('Invalid or missing image URL', { status: 400 });
  }

  try {
    const upstreamRes = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://wallpapercat.com/',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
      },
    });

    if (!upstreamRes.ok) {
      return new Response(`Upstream fetch failed: ${upstreamRes.statusText}`, { status: 502 });
    }

    // Record real server-side download count (non-blocking; never fails download)
    const slugToTrack = requestedSlug || urlToSlugMap.get(targetUrl.trim()) || '';
    if (slugToTrack) {
      const trackPromise = recordWallpaperDownload(slugToTrack, locals).catch(() => {});
      const ctx = (locals as any)?.runtime?.ctx;
      if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(trackPromise);
      } else {
        await trackPromise;
      }
    }

    const contentType = upstreamRes.headers.get('content-type') || 'image/jpeg';
    const body = upstreamRes.body;

    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store, max-age=0',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (err: any) {
    return new Response(`Error proxying image download: ${err?.message || err}`, { status: 500 });
  }
};
