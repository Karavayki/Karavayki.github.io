import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Games: one YAML file per game in src/content/games/, with its screenshot next to it.
const games = defineCollection({
  loader: glob({ pattern: '*.{yaml,yml}', base: './src/content/games' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      // One or two sentences: what you do in the game.
      blurb: z.string(),
      // Where to play it. Full https address.
      play: z.url(),
      // Source code. Full https address.
      source: z.url().optional(),
      image: image().optional(),
      imageAlt: z.string().optional(),
      // Short facts shown under the blurb, for example "Keyboard or touch".
      facts: z.array(z.string()).default([]),
      // featured: big cards at the top. development: the "Games in development" section
      // under them. sketches: the smaller "Older game sketches" section further down.
      group: z.enum(['featured', 'development', 'sketches']).default('featured'),
      // Smaller numbers come first.
      order: z.number().default(100),
      // true keeps the game off the site (for a game that isn't public yet).
      hidden: z.boolean().default(false),
    }),
});

// Blog posts: one Markdown file per post in src/content/posts/.
// The file name becomes the address: my-first-post.md -> /blog/my-first-post/
const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    // true keeps the post off the site while you write it.
    draft: z.boolean().default(false),
  }),
});

// Music and video: one YAML file per item in src/content/media/.
// The audio or video itself stays on YouTube, Vimeo, SoundCloud or Bandcamp;
// the site only embeds their player.
const media = defineCollection({
  loader: glob({ pattern: '*.{yaml,yml}', base: './src/content/media' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    note: z.string().optional(),
    hidden: z.boolean().default(false),
    embed: z.discriminatedUnion('provider', [
      // The id after "v=" in a YouTube address.
      z.object({ provider: z.literal('youtube'), id: z.string().regex(/^[\w-]{6,20}$/) }),
      // The number in a Vimeo address.
      z.object({ provider: z.literal('vimeo'), id: z.string().regex(/^\d+$/) }),
      // The normal SoundCloud address of the track or playlist.
      z.object({
        provider: z.literal('soundcloud'),
        url: z.url().refine((u) => new URL(u).hostname === 'soundcloud.com', 'Must be a soundcloud.com address'),
      }),
      // From Bandcamp's Share/Embed box: "album=123" or "track=123".
      z.object({
        provider: z.literal('bandcamp'),
        kind: z.enum(['album', 'track']),
        id: z.string().regex(/^\d+$/),
      }),
    ]),
  }),
});

export const collections = { games, posts, media };
