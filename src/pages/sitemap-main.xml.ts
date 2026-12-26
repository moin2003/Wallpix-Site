export const prerender = false;
import type { APIRoute } from 'astro';
import { collections } from '../data/collections';
import { getAllMergedBlogPosts } from '../utils/blogStore';
import { CATALOG_LASTMOD } from '../data/wallpapers';

const LEGAL_LASTMOD = '2026-12-24';

export const GET: APIRoute = async ({ locals }) => {
  const blogPosts = await getAllMergedBlogPosts(locals);
  const siteUrl = 'https://www.walpix.site';

  const latestBlogDate = blogPosts.reduce((max, p) => {
    const d = p.updatedDate || p.publishDate || '';
    return d > max ? d : max;
  }, CATALOG_LASTMOD);

  const corePages = [
    { url: '/', lastmod: latestBlogDate },
    { url: '/wallpapers', lastmod: CATALOG_LASTMOD },
    { url: '/categories', lastmod: CATALOG_LASTMOD },
    { url: '/topics', lastmod: CATALOG_LASTMOD },
    { url: '/collections', lastmod: CATALOG_LASTMOD },
    { url: '/community', lastmod: CATALOG_LASTMOD },
    { url: '/blog', lastmod: latestBlogDate },
    { url: '/tools', lastmod: CATALOG_LASTMOD },
    { url: '/tool/cropper', lastmod: CATALOG_LASTMOD },
    { url: '/tool/avatar', lastmod: CATALOG_LASTMOD },
    { url: '/tool/splitter', lastmod: CATALOG_LASTMOD },
    { url: '/tool/mockup', lastmod: CATALOG_LASTMOD },
    { url: '/about', lastmod: LEGAL_LASTMOD },
    { url: '/license', lastmod: '2026-12-26' },
    { url: '/privacy', lastmod: '2026-10-04' },
    { url: '/terms', lastmod: '2026-10-04' },
    { url: '/dmca', lastmod: '2026-10-04' },
    { url: '/contact', lastmod: '2026-10-04' },
  ];

  const collectionUrls = collections.map((col) => ({
    url: `/collections/${col.slug}`,
    lastmod: CATALOG_LASTMOD,
  }));

  const blogUrls = blogPosts.map((post) => ({
    url: `/blog/${post.slug}`,
    lastmod: post.updatedDate || post.publishDate || CATALOG_LASTMOD,
  }));

  const allUrls = [...corePages, ...collectionUrls, ...blogUrls];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (item) => `  <url>
    <loc>${siteUrl}${item.url}</loc>
    <lastmod>${item.lastmod}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>`;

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
