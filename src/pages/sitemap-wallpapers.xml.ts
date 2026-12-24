export const prerender = true;
import type { APIRoute } from 'astro';
import { wallpapers, resolveCategorySlug, CATALOG_LASTMOD } from '../data/wallpapers';

export const GET: APIRoute = async () => {
  const siteUrl = 'https://www.walpix.site';
  const buckets = Array.from(new Set(wallpapers.map((wp) => resolveCategorySlug(wp.category)))).sort();

  const childSitemaps = [
    '/sitemap-wallpapers-priority.xml',
    ...buckets.map((cat) => `/sitemap-wallpapers-${cat}.xml`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${childSitemaps
  .map(
    (sm) => `  <sitemap>
    <loc>${siteUrl}${sm}</loc>
    <lastmod>${CATALOG_LASTMOD}</lastmod>
  </sitemap>`
  )
  .join('\n')}
</sitemapindex>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
