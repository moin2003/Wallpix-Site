export const prerender = false;
import type { APIRoute } from 'astro';
import { getAllMergedBlogPosts } from '../utils/blogStore';
import { wallpapers, resolveCategorySlug, CATALOG_LASTMOD } from '../data/wallpapers';

const LEGAL_LASTMOD = '2026-12-24';

export const GET: APIRoute = async ({ locals }) => {
  const siteUrl = 'https://www.walpix.site';
  const blogPosts = await getAllMergedBlogPosts(locals);
  const latestBlogDate = blogPosts.reduce((max, p) => {
    const d = p.updatedDate || p.publishDate || '';
    return d > max ? d : max;
  }, LEGAL_LASTMOD);

  const categoryBuckets = Array.from(
    new Set(wallpapers.map((wp) => resolveCategorySlug(wp.category)))
  ).sort();

  const sitemaps = [
    { loc: '/sitemap-main.xml', lastmod: latestBlogDate },
    { loc: '/sitemap-categories.xml', lastmod: CATALOG_LASTMOD },
    { loc: '/sitemap-screens.xml', lastmod: CATALOG_LASTMOD },
    { loc: '/sitemap-tags.xml', lastmod: CATALOG_LASTMOD },
    { loc: '/sitemap-images.xml', lastmod: CATALOG_LASTMOD },
    { loc: '/sitemap-wallpapers-priority.xml', lastmod: CATALOG_LASTMOD },
    ...categoryBuckets.map((cat) => ({
      loc: `/sitemap-wallpapers-${cat}.xml`,
      lastmod: CATALOG_LASTMOD,
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps
  .map(
    (sm) => `  <sitemap>
    <loc>${siteUrl}${sm.loc}</loc>
    <lastmod>${sm.lastmod}</lastmod>
  </sitemap>`
  )
  .join('\n')}
</sitemapindex>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0, must-revalidate',
    },
  });
};

export const HEAD: APIRoute = async (ctx) => {
  const res = await GET(ctx);
  return new Response(null, {
    status: res.status,
    headers: res.headers,
  });
};
