export const prerender = true;
import type { APIRoute } from 'astro';
import {
  getAllTags,
  CATEGORIES,
  CATALOG_LASTMOD,
  MIN_INDEXABLE_TAG_COUNT,
  getLiveSubTopicCount,
  getIndexableTagSlugs,
  isSourceNameTag,
} from '../data/wallpapers';
import { MAIN_CATEGORIES } from '../data/taxonomy';

export const GET: APIRoute = async () => {
  const siteUrl = 'https://www.walpix.site';
  const categorySlugSet = new Set(CATEGORIES.map((c) => c.slug));
  const allowedTopTags = getIndexableTagSlugs();

  // Exclude slugs already promoted as /category/{cat}/{sub} hub pages in sitemap-categories.xml
  const promotedSubHubSlugs = new Set<string>();
  for (const cat of MAIN_CATEGORIES) {
    for (const sub of cat.subTopics || []) {
      if (!sub.slug || isSourceNameTag(sub.slug)) continue;
      if (getLiveSubTopicCount(sub.slug) >= MIN_INDEXABLE_TAG_COUNT) {
        promotedSubHubSlugs.add(sub.slug);
      }
    }
  }

  const indexableTags = getAllTags().filter(
    (t) =>
      allowedTopTags.has(t.slug) &&
      !categorySlugSet.has(t.slug) &&
      !promotedSubHubSlugs.has(t.slug)
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/tag</loc>
    <lastmod>${CATALOG_LASTMOD}</lastmod>
  </url>
${indexableTags
  .map(
    (tag) => `  <url>
    <loc>${siteUrl}/tag/${tag.slug}</loc>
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
