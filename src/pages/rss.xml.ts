import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { SITE } from '../config/site';
import { getSnowModPortalData } from '../lib/snowmod';

interface FeedItem {
  title: string;
  link: string;
  pubDate: Date;
  description: string;
  categories?: string[];
}

function contentSlug(id: string): string {
  return id.replace(/\.(?:md|mdx)$/i, '');
}

function markdownSummary(markdown = '', maxLength = 240): string {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}(?:#{1,6}|>|[-+*]|\d+\.)\s+/gm, '')
    .replace(/^\s*\|?(?:\s*:?-+:?\s*\|?)+\s*$/gm, ' ')
    .replace(/[|*_~`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return '';
  return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text;
}

export async function GET(context: APIContext) {
  const [posts, guides, { releases }] = await Promise.all([
    getCollection('blog', ({ data }) => !data.draft),
    getCollection('guides'),
    getSnowModPortalData(),
  ]);

  const postItems: FeedItem[] = posts.map((post) => ({
    title: post.data.title,
    pubDate: post.data.pubDate,
    description: post.data.description,
    link: `/blog/${contentSlug(post.id)}/`,
    categories: [post.data.category, ...post.data.tags],
  }));

  const guideItems: FeedItem[] = guides.map((guide) => ({
    title: guide.data.title,
    pubDate: guide.data.updatedDate,
    description: guide.data.description,
    link: `/guides/${contentSlug(guide.id)}/`,
  }));

  const releaseItems: FeedItem[] = releases
    .filter((release) => !Number.isNaN(new Date(release.publishedAt).getTime()))
    .slice(0, 15)
    .map((release) => ({
      title: `[SnowMod] ${release.name || release.tagName}`,
      pubDate: new Date(release.publishedAt),
      description:
        markdownSummary(release.body) ||
        `SnowMod ${release.tagName} 已发布，当前累计 ${release.totalDownloads.toLocaleString('zh-CN')} 次下载。`,
      link: `/changelog/#release-${release.tagName}`,
    }));

  const items = [...postItems, ...guideItems, ...releaseItems].sort(
    (a, b) => b.pubDate.valueOf() - a.pubDate.valueOf()
  );

  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site ?? SITE.url,
    items,
    customData: '<language>zh-cn</language>',
  });
}
