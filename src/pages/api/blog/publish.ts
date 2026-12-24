export const prerender = false;
import type { APIRoute } from 'astro';
import {
  buildMarkdownFrontmatterFile,
  checkDailyPublishRateLimit,
  compileMarkdownToHtml,
  deleteBlogRecord,
  getRuntimeEnv,
  incrementDailyPublishRateLimit,
  saveBlogRecord,
  slugExists,
} from '../../../utils/blogStore';
import type { BlogPost } from '../../../data/blogPosts';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_DAILY_REQUESTS = 10;

function jsonResponse(body: Record<string, any>, status = 200): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}

function timingSafeMatch(provided: string, expected: string): boolean {
  const enc = new TextEncoder();
  const a = enc.encode(provided);
  const b = enc.encode(expected);
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function extractApiKey(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const trimmed = authHeader.trim();
  if (!trimmed) return null;
  if (/^Bearer\s+/i.test(trimmed)) {
    return trimmed.replace(/^Bearer\s+/i, '').trim() || null;
  }
  return trimmed;
}

function verifyAuthorization(request: Request, locals: any): { ok: true } | { ok: false; response: Response } {
  const env = getRuntimeEnv(locals);
  const expectedKey = typeof env.BLOG_PUBLISH_API_KEY === 'string' ? env.BLOG_PUBLISH_API_KEY.trim() : '';

  if (!expectedKey) {
    return {
      ok: false,
      response: jsonResponse(
        { success: false, error: 'Server configuration error: BLOG_PUBLISH_API_KEY is not configured' },
        500
      ),
    };
  }

  const providedKey = extractApiKey(request.headers.get('authorization'));
  if (!providedKey || !timingSafeMatch(providedKey, expectedKey)) {
    return {
      ok: false,
      response: jsonResponse(
        { success: false, error: 'Unauthorized: missing or invalid API key in Authorization header' },
        401
      ),
    };
  }

  return { ok: true };
}

async function syncMarkdownToGitHubIfConfigured(
  slug: string,
  markdownFileContent: string,
  title: string,
  locals: any
): Promise<{ synced: boolean; commitSha?: string }> {
  const env = getRuntimeEnv(locals);
  const ghToken = typeof env.GITHUB_TOKEN === 'string' ? env.GITHUB_TOKEN.trim() : '';
  if (!ghToken) return { synced: false };

  const repo = typeof env.GITHUB_REPO === 'string' && env.GITHUB_REPO.trim()
    ? env.GITHUB_REPO.trim()
    : 'moin2003/Wallpix-Site';
  const branch = typeof env.GITHUB_BRANCH === 'string' && env.GITHUB_BRANCH.trim()
    ? env.GITHUB_BRANCH.trim()
    : 'main';

  const encodedContent = btoa(
    Array.from(new TextEncoder().encode(markdownFileContent), (b) => String.fromCharCode(b)).join('')
  );

  const ghRes = await fetch(`https://api.github.com/repos/${repo}/contents/content/blog/${slug}.md`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${ghToken}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'Walpix-Blog-Publish-API/1.0',
    },
    body: JSON.stringify({
      message: `feat(blog): publish ${title} (${slug})`,
      content: encodedContent,
      branch,
    }),
  });

  if (!ghRes.ok) {
    return { synced: false };
  }
  const ghJson: any = await ghRes.json().catch(() => ({}));
  return { synced: true, commitSha: ghJson?.commit?.sha };
}

async function triggerDeployHookIfConfigured(locals: any): Promise<boolean> {
  const env = getRuntimeEnv(locals);
  const hookUrl = env.VERCEL_DEPLOY_HOOK_URL || env.DEPLOY_HOOK_URL;
  if (typeof hookUrl !== 'string' || !hookUrl.startsWith('https://')) return false;
  try {
    const res = await fetch(hookUrl, { method: 'POST' });
    return res.ok;
  } catch {
    return false;
  }
}

async function purgeCloudflareCache(urls: string[], locals: any): Promise<{ purgedUrls: string[]; zonePurged: boolean }> {
  const purgedUrls: string[] = [];

  // 1. Purge local PoP Cache API entries if present
  try {
    const defaultCache = (caches as any)?.default;
    if (defaultCache && typeof defaultCache.delete === 'function') {
      await Promise.allSettled(
        urls.map(async (u) => {
          await defaultCache.delete(new Request(u));
          purgedUrls.push(u);
        })
      );
    }
  } catch {}

  // 2. Purge global Cloudflare CDN edge cache via Zone Purge API if configured
  let zonePurged = false;
  try {
    const env = getRuntimeEnv(locals);
    const zoneId = typeof env.CLOUDFLARE_ZONE_ID === 'string' ? env.CLOUDFLARE_ZONE_ID.trim() : '';
    const cfToken = typeof env.CLOUDFLARE_API_TOKEN === 'string' ? env.CLOUDFLARE_API_TOKEN.trim() : '';
    if (zoneId && cfToken) {
      const res = await fetch(`https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ files: urls }),
      });
      zonePurged = res.ok;
    }
  } catch {}

  return {
    purgedUrls: purgedUrls.length > 0 ? purgedUrls : urls,
    zonePurged,
  };
}

async function submitIndexNow(
  urls: string[],
  locals: any
): Promise<{ submitted: boolean; status?: number; urls: string[] }> {
  const env = getRuntimeEnv(locals);
  const key =
    typeof env.INDEXNOW_KEY === 'string' && env.INDEXNOW_KEY.trim()
      ? env.INDEXNOW_KEY.trim()
      : 'c34d02843f7445619ec1216bcaf44336';
  const host = 'www.walpix.site';
  const payload = {
    host,
    key,
    keyLocation: `https://${host}/${key}.txt`,
    urlList: urls,
  };

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify(payload),
    });
    return {
      submitted: res.status === 200 || res.status === 202,
      status: res.status,
      urls,
    };
  } catch {
    return { submitted: false, urls };
  }
}

export const POST: APIRoute = async ({ request, locals }) => {
  // 1. Strict API Key Auth (No key = 401, wrong key = 401)
  const auth = verifyAuthorization(request, locals);
  if (!auth.ok) return auth.response;

  // 2. Rate limit: 10 publish requests / UTC day
  const rate = await checkDailyPublishRateLimit(MAX_DAILY_REQUESTS, locals);
  if (!rate.allowed) {
    return jsonResponse(
      {
        success: false,
        error: `Rate limit exceeded: maximum ${MAX_DAILY_REQUESTS} publish requests per day`,
        rateLimit: {
          limit: MAX_DAILY_REQUESTS,
          used: rate.used,
          remaining: 0,
          resetAt: rate.resetAt,
        },
      },
      429
    );
  }

  // 3. Parse JSON payload
  let payload: Record<string, any>;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ success: false, error: 'Invalid JSON request body' }, 400);
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return jsonResponse({ success: false, error: 'Request body must be a JSON object' }, 400);
  }

  // 4. Extract & validate required fields
  const title = String(payload.title || '').trim();
  const slug = String(payload.slug || '').trim();
  const metaDescription = String(
    payload.metaDescription ?? payload.meta_description ?? payload.excerpt ?? payload.description ?? ''
  ).trim();
  const markdownBody = String(
    payload.markdownBody ?? payload.markdown_body ?? payload.markdown ?? payload.body ?? payload.content ?? ''
  ).trim();
  const featuredImageUrl = String(
    payload.featuredImageUrl ??
      payload.featured_image_url ??
      payload.featuredImage ??
      payload.featured_image ??
      payload.coverImage ??
      ''
  ).trim();

  let tags: string[] = [];
  if (Array.isArray(payload.tags)) {
    tags = payload.tags.map((t: any) => String(t).trim()).filter(Boolean);
  } else if (typeof payload.tags === 'string') {
    tags = payload.tags
      .split(',')
      .map((t: string) => t.trim())
      .filter(Boolean);
  }

  if (!title || title.length < 5 || title.length > 200) {
    return jsonResponse({ success: false, error: 'Field "title" is required (5 to 200 characters)' }, 400);
  }

  if (!slug || slug.length < 3 || slug.length > 120 || !SLUG_REGEX.test(slug)) {
    return jsonResponse(
      {
        success: false,
        error:
          'Invalid "slug" format: must be 3-120 lowercase alphanumeric characters separated by single hyphens (e.g. "oled-4k-wallpaper-guide")',
      },
      400
    );
  }

  if (!metaDescription || metaDescription.length < 10 || metaDescription.length > 320) {
    return jsonResponse(
      { success: false, error: 'Field "metaDescription" is required (10 to 320 characters)' },
      400
    );
  }

  if (!markdownBody || markdownBody.length < 20) {
    return jsonResponse(
      { success: false, error: 'Field "markdownBody" is required (minimum 20 characters)' },
      400
    );
  }

  if (tags.length === 0 || tags.length > 20) {
    return jsonResponse(
      { success: false, error: 'Field "tags" is required (array of 1 to 20 tags)' },
      400
    );
  }

  if (!featuredImageUrl || (!/^https?:\/\/\S+$/i.test(featuredImageUrl) && !featuredImageUrl.startsWith('/'))) {
    return jsonResponse(
      { success: false, error: 'Field "featuredImageUrl" must be a valid https:// URL or root-relative /path' },
      400
    );
  }

  // 5. Reject duplicate slugs across static, content/blog/*.md, and dynamic posts
  if (await slugExists(slug, locals)) {
    return jsonResponse(
      { success: false, error: `Duplicate slug: a post with slug "${slug}" already exists` },
      409
    );
  }

  // 6. Compile Markdown & construct content/blog/[slug].md frontmatter document
  const publishDate =
    typeof payload.publishDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(payload.publishDate.trim())
      ? payload.publishDate.trim()
      : new Date().toISOString().slice(0, 10);

  const htmlContent = compileMarkdownToHtml(markdownBody);
  const wordCount = markdownBody.split(/\s+/).filter(Boolean).length;
  const readTime =
    typeof payload.readTime === 'string' && payload.readTime.trim()
      ? payload.readTime.trim()
      : `${Math.max(3, Math.round(wordCount / 220))} min read`;

  const category =
    typeof payload.category === 'string' && payload.category.trim()
      ? payload.category.trim()
      : 'Display Guides';

  const author = {
    name: String(payload.author?.name || 'Alex Vance').trim(),
    role: String(payload.author?.role || 'Display Hardware & Calibration Specialist').trim(),
    avatar: String(
      payload.author?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&q=80'
    ).trim(),
  };

  const filePath = `content/blog/${slug}.md`;
  const rawMarkdown = buildMarkdownFrontmatterFile({
    title,
    slug,
    excerpt: metaDescription,
    publishDate,
    readTime,
    category,
    coverImage: featuredImageUrl,
    tags,
    author,
    markdownBody,
  });

  const post: BlogPost = {
    slug,
    title,
    excerpt: metaDescription,
    publishDate,
    readTime,
    author,
    coverImage: featuredImageUrl,
    category,
    tags,
    content: htmlContent,
    relatedWallpaperSlugs: Array.isArray(payload.relatedWallpaperSlugs)
      ? payload.relatedWallpaperSlugs.map(String)
      : [],
  };

  try {
    await saveBlogRecord(
      {
        slug,
        filePath,
        rawMarkdown,
        createdAt: new Date().toISOString(),
        post,
      },
      locals
    );

    const ghSync = await syncMarkdownToGitHubIfConfigured(slug, rawMarkdown, title, locals);
    const deployTriggered = await triggerDeployHookIfConfigured(locals);
    const publishedUrl = `https://www.walpix.site/blog/${slug}`;
    await purgeCloudflareCache(
      [
        publishedUrl,
        'https://www.walpix.site/blog',
        'https://www.walpix.site/sitemap-main.xml',
      ],
      locals
    );
    const indexNow = await submitIndexNow(
      [
        publishedUrl,
        'https://www.walpix.site/blog',
        'https://www.walpix.site/sitemap-main.xml',
        'https://www.walpix.site/sitemap.xml',
      ],
      locals
    );
    const updatedQuota = await incrementDailyPublishRateLimit(MAX_DAILY_REQUESTS, locals);

    return jsonResponse(
      {
        success: true,
        message: 'Blog post published and live',
        slug,
        url: publishedUrl,
        file: filePath,
        githubSynced: ghSync.synced,
        redeployTriggered: deployTriggered || ghSync.synced,
        indexNow,
        rateLimit: {
          limit: MAX_DAILY_REQUESTS,
          used: updatedQuota.used,
          remaining: updatedQuota.remaining,
          resetAt: rate.resetAt,
        },
      },
      201
    );
  } catch (err: any) {
    return jsonResponse(
      {
        success: false,
        error: `Failed to store blog post: ${err?.message || 'Internal storage error'}`,
      },
      500
    );
  }
};

export const DELETE: APIRoute = async ({ request, url, locals }) => {
  const auth = verifyAuthorization(request, locals);
  if (!auth.ok) return auth.response;

  let slug = (url.searchParams.get('slug') || '').trim();
  if (!slug) {
    try {
      const body = await request.json();
      slug = String(body?.slug || '').trim();
    } catch {}
  }

  if (!slug || !SLUG_REGEX.test(slug)) {
    return jsonResponse({ success: false, error: 'Valid "slug" is required to delete a post' }, 400);
  }

  const deleted = await deleteBlogRecord(slug, locals);
  if (!deleted) {
    return jsonResponse({ success: false, error: `Dynamic blog post "${slug}" not found` }, 404);
  }

  const purgeResult = await purgeCloudflareCache(
    [
      `https://www.walpix.site/blog/${slug}`,
      'https://www.walpix.site/blog',
      'https://www.walpix.site/sitemap-main.xml',
    ],
    locals
  );

  return jsonResponse({
    success: true,
    message: `Blog post "${slug}" deleted`,
    slug,
    purgedUrls: purgeResult.purgedUrls,
    zonePurged: purgeResult.zonePurged,
  });
};

export const ALL: APIRoute = () => {
  return jsonResponse({ success: false, error: 'Method not allowed. Use POST /api/blog/publish' }, 405);
};
