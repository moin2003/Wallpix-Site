import { defineMiddleware } from 'astro:middleware';
import { CATEGORIES, resolveCategorySlug } from './data/wallpapers';

const CANONICAL_CATEGORY_SLUGS = new Set(CATEGORIES.map((c) => c.slug));

export const onRequest = defineMiddleware(async (context, next) => {
  const pathname = context.url.pathname;
  const withoutHtml = pathname.replace(/\/index\.html$/i, '').replace(/\.html$/i, '');
  const cleanPath = withoutHtml.length > 1 ? withoutHtml.replace(/\/+$/, '') : '/';

  // 0a. Canonical non-trailing-slash 301 redirect for all SSR page routes (fixes /blog/.../ 404 → 301)
  if (
    pathname.length > 1 &&
    pathname.endsWith('/') &&
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/_astro/') &&
    !/\.[a-z0-9]+$/i.test(cleanPath)
  ) {
    return context.redirect(`${cleanPath}${context.url.search}`, 301);
  }

  // 0. SEO 301 Redirects for legacy/broken/duplicate routes
  if (cleanPath === '/tool/resizer') {
    return context.redirect(`/tool/cropper${context.url.search}`, 301);
  }
  if (cleanPath === '/screen/for-laptop') {
    return context.redirect('/screen/desktop-wallpapers', 301);
  }
  if (cleanPath === '/screen/for-iphone') {
    return context.redirect('/screen/phone-wallpapers', 301);
  }

  // Canonicalize legacy/duplicate/unslugified /category/* paths (e.g. /category/nature -> /category/nature-scenery, /category/anime-&-manga -> /category/anime)
  const catMatch = cleanPath.match(/^\/category\/([^/]+)(\/[^/]+)?$/);
  if (catMatch) {
    let rawCat = catMatch[1];
    try {
      rawCat = decodeURIComponent(rawCat);
    } catch {}
    const subSegment = catMatch[2] || '';
    const lowerRaw = rawCat.toLowerCase();

    if (lowerRaw === 'curated-phone' && !subSegment) {
      return context.redirect('/screen/phone-wallpapers', 301);
    }

    if (!CANONICAL_CATEGORY_SLUGS.has(lowerRaw)) {
      const resolved = resolveCategorySlug(rawCat);
      const targetCat = resolved === 'all' && lowerRaw !== 'all' && lowerRaw !== 'all-wallpapers' ? 'all' : resolved;
      return context.redirect(`/category/${targetCat}${subSegment}`, 301);
    }
  }

  const response = await next();

  // 1. Image Download Proxy API - Immutable Edge Caching
  // Images from upstream CDN are static and immutable; caching for 7 days saves Cloudflare Worker CPU
  if (pathname.startsWith('/api/download')) {
    response.headers.set('Cache-Control', 'public, max-age=604800, immutable');
    response.headers.set('Cloudflare-CDN-Cache-Control', 'public, max-age=604800');
    response.headers.set('CDN-Cache-Control', 'public, max-age=604800');
    return response;
  }

  // 2. Wallpaper Feed API - 24-Hour Edge Caching
  // Caching feed pages absorbs repetitive pagination and automation scrapes at 0ms Worker CPU time
  if (pathname.startsWith('/api/wallpapers')) {
    response.headers.set('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400');
    response.headers.set('Cloudflare-CDN-Cache-Control', 'public, max-age=86400, stale-while-revalidate=86400');
    response.headers.set('CDN-Cache-Control', 'public, max-age=86400, stale-while-revalidate=86400');
    return response;
  }

  // Other API routes if any
  if (pathname.startsWith('/api/')) {
    return response;
  }

  // Dynamic Blog & dynamic sitemap index/main routes: never edge-cache so API publishes/deletes reflect immediately (0s stale)
  if (
    cleanPath === '/blog' ||
    cleanPath.startsWith('/blog/') ||
    cleanPath === '/sitemap-main.xml' ||
    cleanPath === '/sitemap.xml' ||
    cleanPath === '/sitemap-index.xml'
  ) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    response.headers.set('Cloudflare-CDN-Cache-Control', 'no-store');
    response.headers.set('CDN-Cache-Control', 'no-store');
    return response;
  }

  // 3. Edge CDN Caching for all HTML pages and sitemaps
  // s-maxage=86400 instructs Cloudflare Edge to cache the rendered page for 24 hours
  // Cloudflare-CDN-Cache-Control guarantees Cloudflare edge servers serve cached HTML without executing Workers
  // stale-while-revalidate=604800 serves edge cache instantly while refreshing in background
  // This drastically reduces Cloudflare Worker CPU execution time to near 0ms
  response.headers.set(
    'Cache-Control',
    'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800'
  );
  response.headers.set(
    'Cloudflare-CDN-Cache-Control',
    'public, max-age=86400, stale-while-revalidate=604800'
  );
  response.headers.set(
    'CDN-Cache-Control',
    'public, max-age=86400, stale-while-revalidate=604800'
  );

  return response;
});
