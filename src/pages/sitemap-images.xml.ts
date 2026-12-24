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

function isOwnDomainImage(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === 'www.walpix.site' || host === 'walpix.site' || host === 'cdn.walpix.site' || host === 'img.walpix.site';
  } catch {
    return false;
  }
}

export const GET: APIRoute = async () => {
  const siteUrl = 'https://www.walpix.site';

  // Core own-domain visual assets hosted directly on www.walpix.site
  const coreAssets = [
    {
      page: '/',
      image: `${siteUrl}/images/hero-astronaut-master.webp`,
      title: 'WALPIX 4K Ultra HD Wallpaper Showcase',
      caption: 'Curated 4K Ultra HD wallpaper gallery for desktop and mobile displays',
    },
    {
      page: '/',
      image: `${siteUrl}/images/walpix-og-1200x630.jpg`,
      title: 'WALPIX 4K Wallpapers Brand Banner',
      caption: 'WALPIX 4K free desktop, ultrawide, and mobile wallpaper collection',
    },
    {
      page: '/tool/mockup',
      image: `${siteUrl}/images/s24-ultra-mockup.webp`,
      title: 'WALPIX Live Phone Wallpaper Mockup Preview',
      caption: 'Preview 4K vertical wallpapers directly on smartphone display frames',
    },
  ];

  // Any wallpaper already migrated to own-domain hosting is included automatically
  const selfHostedWallpapers = wallpapers.filter((wp) => isOwnDomainImage(wp.sourceCdn));

  const entries: string[] = [];

  for (const a of coreAssets) {
    entries.push(`  <url>
    <loc>${siteUrl}${a.page}</loc>
    <lastmod>${CATALOG_LASTMOD}</lastmod>
    <image:image>
      <image:loc>${escapeXml(a.image)}</image:loc>
      <image:title>${escapeXml(a.title)}</image:title>
      <image:caption>${escapeXml(a.caption)}</image:caption>
    </image:image>
  </url>`);
  }

  for (const wp of selfHostedWallpapers) {
    const imgUrl = wp.sourceCdn.startsWith('http') ? wp.sourceCdn : `${siteUrl}${wp.sourceCdn}`;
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
