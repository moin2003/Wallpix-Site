export const prerender = true;
import type { APIRoute } from 'astro';
import { wallpapers, resolveCategorySlug, CATALOG_LASTMOD } from '../data/wallpapers';

export function getStaticPaths() {
  const buckets = new Set<string>();
  for (const wp of wallpapers) {
    buckets.add(resolveCategorySlug(wp.category));
  }
  return Array.from(buckets)
    .sort()
    .map((category) => ({
      params: { category },
    }));
}

export const GET: APIRoute = async ({ params }) => {
  const siteUrl = 'https://www.walpix.site';
  const catSlug = params.category || 'all';
  const items = wallpapers.filter((wp) => resolveCategorySlug(wp.category) === catSlug);

  // Note: off-domain <image:image> entries are intentionally omitted until primary images are self-hosted on walpix.site.
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items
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
