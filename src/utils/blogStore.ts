import { micromark } from 'micromark';
import { gfm, gfmHtml } from 'micromark-extension-gfm';
import { blogPosts as staticBlogPosts, type BlogPost } from '../data/blogPosts';

export interface StoredBlogRecord {
  slug: string;
  filePath: string;
  rawMarkdown: string;
  createdAt: string;
  post: BlogPost;
}

// Fallback in-memory store when running locally without Cloudflare KV
const memoryPosts = new Map<string, StoredBlogRecord>();
const memoryRateLimits = new Map<string, number>();

export function getRuntimeEnv(locals?: any): Record<string, any> {
  const cfEnv = locals?.runtime?.env || {};
  const nodeEnv = typeof process !== 'undefined' && process.env ? process.env : {};
  const metaEnv = (import.meta as any)?.env || {};
  return new Proxy(
    {},
    {
      get(_target, prop: string) {
        if (cfEnv && cfEnv[prop] !== undefined) return cfEnv[prop];
        if (nodeEnv && nodeEnv[prop] !== undefined) return nodeEnv[prop];
        if (metaEnv && metaEnv[prop] !== undefined) return metaEnv[prop];
        return undefined;
      },
    }
  );
}

export function compileMarkdownToHtml(markdown: string): string {
  return micromark(markdown, {
    extensions: [gfm()],
    htmlExtensions: [gfmHtml()],
  });
}

function yamlEscape(val: string): string {
  return `"${String(val).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ')}"`;
}

export function buildMarkdownFrontmatterFile(params: {
  title: string;
  slug: string;
  excerpt: string;
  publishDate: string;
  readTime: string;
  category: string;
  coverImage: string;
  tags: string[];
  author: { name: string; role: string; avatar: string };
  markdownBody: string;
}): string {
  const tagsYaml = params.tags.map((t) => `  - ${yamlEscape(t)}`).join('\n');
  return [
    '---',
    `title: ${yamlEscape(params.title)}`,
    `slug: ${yamlEscape(params.slug)}`,
    `excerpt: ${yamlEscape(params.excerpt)}`,
    `publishDate: ${yamlEscape(params.publishDate)}`,
    `readTime: ${yamlEscape(params.readTime)}`,
    `category: ${yamlEscape(params.category)}`,
    `coverImage: ${yamlEscape(params.coverImage)}`,
    'tags:',
    tagsYaml,
    'author:',
    `  name: ${yamlEscape(params.author.name)}`,
    `  role: ${yamlEscape(params.author.role)}`,
    `  avatar: ${yamlEscape(params.author.avatar)}`,
    '---',
    '',
    params.markdownBody.trim(),
    '',
  ].join('\n');
}

export async function getDynamicBlogPosts(locals?: any): Promise<BlogPost[]> {
  const env = getRuntimeEnv(locals);
  const kv = env.WALPIX_BLOG_KV;

  if (kv && typeof kv.get === 'function') {
    try {
      const indexRaw = await kv.get('posts:index');
      const slugs: string[] = indexRaw ? JSON.parse(indexRaw) : [];
      if (!Array.isArray(slugs) || slugs.length === 0) return [];

      const records = await Promise.all(
        slugs.map(async (s) => {
          try {
            const raw = await kv.get(`post:${s}`);
            if (!raw) return null;
            const parsed = JSON.parse(raw) as StoredBlogRecord;
            return parsed?.post || null;
          } catch {
            return null;
          }
        })
      );
      return records.filter((p): p is BlogPost => Boolean(p && p.slug));
    } catch {
      return [];
    }
  }

  return Array.from(memoryPosts.values())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => r.post);
}

export async function getDynamicBlogPostBySlug(slug: string, locals?: any): Promise<BlogPost | null> {
  const env = getRuntimeEnv(locals);
  const kv = env.WALPIX_BLOG_KV;
  if (kv && typeof kv.get === 'function') {
    try {
      const raw = await kv.get(`post:${slug}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredBlogRecord;
      return parsed?.post || null;
    } catch {
      return null;
    }
  }
  return memoryPosts.get(slug)?.post || null;
}

export async function getAllMergedBlogPosts(locals?: any): Promise<BlogPost[]> {
  const dynamicPosts = await getDynamicBlogPosts(locals);
  if (dynamicPosts.length === 0) return staticBlogPosts;
  const seen = new Set(dynamicPosts.map((p) => p.slug));
  return [...dynamicPosts, ...staticBlogPosts.filter((p) => !seen.has(p.slug))];
}

export async function slugExists(slug: string, locals?: any): Promise<boolean> {
  if (staticBlogPosts.some((p) => p.slug === slug)) return true;
  const existingDynamic = await getDynamicBlogPostBySlug(slug, locals);
  return Boolean(existingDynamic);
}

export async function saveBlogRecord(record: StoredBlogRecord, locals?: any): Promise<void> {
  const env = getRuntimeEnv(locals);
  const kv = env.WALPIX_BLOG_KV;
  if (kv && typeof kv.put === 'function') {
    await kv.put(`post:${record.slug}`, JSON.stringify(record));
    const indexRaw = await kv.get('posts:index');
    const slugs: string[] = indexRaw ? JSON.parse(indexRaw) : [];
    const nextSlugs = [record.slug, ...slugs.filter((s) => s !== record.slug)];
    await kv.put('posts:index', JSON.stringify(nextSlugs));
    return;
  }
  memoryPosts.set(record.slug, record);
}

export async function deleteBlogRecord(slug: string, locals?: any): Promise<boolean> {
  const env = getRuntimeEnv(locals);
  const kv = env.WALPIX_BLOG_KV;
  if (kv && typeof kv.delete === 'function') {
    const existing = await kv.get(`post:${slug}`);
    if (!existing) return false;
    await kv.delete(`post:${slug}`);
    const indexRaw = await kv.get('posts:index');
    const slugs: string[] = indexRaw ? JSON.parse(indexRaw) : [];
    const nextSlugs = slugs.filter((s) => s !== slug);
    await kv.put('posts:index', JSON.stringify(nextSlugs));
    return true;
  }
  return memoryPosts.delete(slug);
}

export async function checkDailyPublishRateLimit(
  maxPerDay = 10,
  locals?: any
): Promise<{ allowed: boolean; used: number; remaining: number; resetAt: string }> {
  const now = new Date();
  const dayKey = now.toISOString().slice(0, 10); // YYYY-MM-DD UTC
  const resetDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
  const resetAt = resetDate.toISOString();
  const kvKey = `ratelimit:publish:${dayKey}`;

  const env = getRuntimeEnv(locals);
  const kv = env.WALPIX_BLOG_KV;
  let used = 0;

  if (kv && typeof kv.get === 'function') {
    const raw = await kv.get(kvKey);
    used = raw ? parseInt(raw, 10) || 0 : 0;
  } else {
    used = memoryRateLimits.get(kvKey) || 0;
  }

  if (used >= maxPerDay) {
    return { allowed: false, used, remaining: 0, resetAt };
  }
  return { allowed: true, used, remaining: maxPerDay - used, resetAt };
}

export async function incrementDailyPublishRateLimit(maxPerDay = 10, locals?: any): Promise<{ used: number; remaining: number }> {
  const dayKey = new Date().toISOString().slice(0, 10);
  const kvKey = `ratelimit:publish:${dayKey}`;
  const env = getRuntimeEnv(locals);
  const kv = env.WALPIX_BLOG_KV;

  if (kv && typeof kv.get === 'function' && typeof kv.put === 'function') {
    const raw = await kv.get(kvKey);
    const nextUsed = (raw ? parseInt(raw, 10) || 0 : 0) + 1;
    await kv.put(kvKey, String(nextUsed), { expirationTtl: 86400 });
    return { used: nextUsed, remaining: Math.max(0, maxPerDay - nextUsed) };
  }

  const nextUsed = (memoryRateLimits.get(kvKey) || 0) + 1;
  memoryRateLimits.set(kvKey, nextUsed);
  return { used: nextUsed, remaining: Math.max(0, maxPerDay - nextUsed) };
}
