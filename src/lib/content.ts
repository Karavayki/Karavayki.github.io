import { getCollection } from 'astro:content';

export async function visibleGames() {
  return (await getCollection('games', (g) => !g.data.hidden)).sort(
    (a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title),
  );
}

export async function publishedPosts() {
  return (await getCollection('posts', (p) => !p.data.draft)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );
}

export async function visibleMedia() {
  return (await getCollection('media', (m) => !m.data.hidden)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );
}
