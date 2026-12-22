// RSS feed at /rss.xml, built only once there is a published post.
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { publishedPosts } from '../lib/content';
import { site } from '../site.config';

export async function getStaticPaths() {
  const posts = await publishedPosts();
  return posts.length > 0 ? [{ params: { feed: 'rss' } }] : [];
}

export async function GET(context: APIContext) {
  const posts = await publishedPosts();
  return rss({
    title: `${site.name}: writing`,
    description: site.description,
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.date,
      link: `/blog/${p.id}/`,
    })),
  });
}
