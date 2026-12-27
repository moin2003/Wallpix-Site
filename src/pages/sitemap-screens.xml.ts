export const prerender = true;
import type { APIRoute } from 'astro';
import { SCREEN_TYPES, CATALOG_LASTMOD } from '../data/wallpapers';
import { ALL_RESOLUTIONS } from '../data/resolutions';

// Exclude empty resolution hubs (0 exact files & non-standard sizes) so we don't push thin/empty URLs
const EXCLUDED_RESOLUTION_SLUGS = new Set(['7680x4320', '5120x1440']);

export const GET: APIRoute = async () => {
  const siteUrl = 'https://www.walpix.site';

  const paths = [
    ...SCREEN_TYPES.filter((s) => s.slug !== 'amoled-black').map((s) => `/screen/${s.slug}`),
    ...ALL_RESOLUTIONS.filter((r) => !EXCLUDED_RESOLUTION_SLUGS.has(r.slug)).map(
      (r) => `/resolution/${r.slug}`
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map(
    (p) => `  <url>
    <loc>${siteUrl}${p}</loc>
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
