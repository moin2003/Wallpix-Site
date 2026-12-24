export const prerender = true;
import type { APIRoute } from 'astro';
import { wallpapers, CATALOG_LASTMOD } from '../data/wallpapers';

const PRIORITY_LIMIT = 1500;

export const GET: APIRoute = async () => {
  const siteUrl = 'https://www.walpix.site';

  const topWallpapers = [...wallpapers]
    .sort((a, b) => (b.downloads || 0) + (b.views || 0) - ((a.downloads || 0) + (a.views || 0)))
    .slice(0, PRIORITY_LIMIT);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${topWallpapers
  .map(
    (wp) => `  <url>
    <loc>${siteUrl}/wallpapers/${wp.slug}</loc>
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
