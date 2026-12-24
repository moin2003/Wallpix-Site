export const prerender = true;
import type { APIRoute } from 'astro';
import { SCREEN_TYPES, CATALOG_LASTMOD } from '../data/wallpapers';

export const GET: APIRoute = async () => {
  const siteUrl = 'https://www.walpix.site';

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SCREEN_TYPES.filter((s) => s.slug !== 'amoled-black')
  .map(
    (screen) => `  <url>
    <loc>${siteUrl}/screen/${screen.slug}</loc>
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
