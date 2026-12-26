export const prerender = true;
import type { APIRoute } from 'astro';
import { wallpapers, cleanWallpaperTitle, CATALOG_LASTMOD } from '../data/wallpapers';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async () => {
  const siteUrl = 'https://www.walpix.site';

  const coreAssets = [
    {
      page: '/',
      images: [
        {
          loc: `${siteUrl}/images/hero-astronaut-master.webp`,
          title: 'WALPIX 4K Ultra HD Wallpaper Showcase',
        },
        {
          loc: `${siteUrl}/images/walpix-og-1200x630.jpg`,
          title: 'WALPIX 4K Wallpapers Brand Banner',
        },
      ],
    },
    {
      page: '/tool/mockup',
      images: [
        {
          loc: `${siteUrl}/images/s24-ultra-mockup.webp`,
          title: 'WALPIX Live Phone Wallpaper Mockup Preview',
        },
      ],
    },
  ];

  const entries: string[] = [];

  for (const a of coreAssets) {
    const imgXml = a.images
      .map(
        (img) => `    <image:image>
      <image:loc>${escapeXml(img.loc)}</image:loc>
      <image:title>${escapeXml(img.title)}</image:title>
    </image:image>`
      )
      .join('\n');
    entries.push(`  <url>
    <loc>${siteUrl}${a.page}</loc>
    <lastmod>${CATALOG_LASTMOD}</lastmod>
${imgXml}
  </url>`);
  }

  // Include every wallpaper page with the exact image URL rendered in its page <img>
  for (const wp of wallpapers) {
    if (!wp.sourceCdn || !wp.slug) continue;
    const imgUrl = wp.sourceCdn.startsWith('http')
      ? wp.sourceCdn
      : `${siteUrl}${wp.sourceCdn}`;
    const cleanTitle = cleanWallpaperTitle(wp.title);
    entries.push(`  <url>
    <loc>${siteUrl}/wallpapers/${wp.slug}</loc>
    <lastmod>${CATALOG_LASTMOD}</lastmod>
    <image:image>
      <image:loc>${escapeXml(imgUrl)}</image:loc>
      <image:title>${escapeXml(cleanTitle)}</image:title>
    </image:image>
  </url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
