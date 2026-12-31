# karavayki.github.io

The personal site of Andrei Kuznetsov, with links to play my browser games.
Built with [Astro](https://astro.build/) and hosted on GitHub Pages.

Live at <https://karavayki.github.io/> once Pages is on (see [Publish](#publish)).

## How it is organised

| What | Where |
|---|---|
| Your name, intro text and links | `src/site.config.ts` |
| Games (one YAML file + screenshot each) | `src/content/games/` |
| Blog posts (one Markdown file each) | `src/content/posts/` |
| Music and video (one YAML file each) | `src/content/media/` |
| Colours, fonts, spacing | `src/styles/global.css` |
| Pages | `src/pages/` |

A section only appears once it has something in it. Today only Games has content,
so the site is one page with no menu. When you publish the first post, the
Writing page (`/blog/`), the RSS feed (`/rss.xml`) and a menu appear by
themselves. The same goes for Music and video (`/media/`). The site never shows an
empty page.

## Change the intro

Edit `src/site.config.ts`. It has your name, one or two sentences under it, a
description for search results, and the list of links (for example GitHub,
LinkedIn).

## Add a game

1. Put a screenshot in `src/content/games/`, for example `my-game.png`.
   About 1024×640 px works best. The site makes small, fast copies by itself.
2. Copy `puppy-finds-home.yaml` to `my-game.yaml` and fill it in:
   `title`, `blurb`, `play` (the address where the game runs), `source`,
   `image: ./my-game.png`, `imageAlt` (one sentence describing the picture),
   `facts`, `order` (smaller comes first) and `group`:
   `featured` (big cards at the top, the default), `development` (the
   "Games in development" section under them) or `sketches` (the smaller
   "Older game sketches" section further down).
3. Push. CI checks that the Play and Source links work before deploying.

To take a game off the site without deleting it, set `hidden: true` in its file.

## Add a blog post

1. Copy `src/content/posts/example-post.md` to a new name. The file name becomes
   the address: `hello-world.md` becomes `/blog/hello-world/`.
2. Fill in `title`, `description` and `date`, write the post in Markdown, and set
   `draft: false`. A post with `draft: true` is never built.

## Add a track or a video

Audio and video files are not stored in this repo. They stay on YouTube, Vimeo,
SoundCloud or Bandcamp, and the site embeds their player. (GitHub Pages limits a
site to about 1 GB and files to 100 MB, so this keeps the site small and fast.)

1. Copy `src/content/media/example-video.yaml` to a new name.
2. Fill in `title`, `date` and one `embed` block. The file explains what each
   provider needs: the YouTube id after `v=`, the Vimeo number, the SoundCloud
   address, or the Bandcamp album or track number from its Share / Embed box.
3. Set `hidden: false`.

## Visit counts

`src/lib/visits.ts` counts visits and Play clicks with [GoatCounter](https://www.goatcounter.com/),
without cookies. Only the live site counts: local copies and automated tests send nothing. To leave your
own browser out, open <https://karavayki.github.io/#toggle-goatcounter> once in it (once more to undo).
Each game has its own small copy of the counter.

## Run it on your computer

Needs Node.js 22.23.4 or newer.

```sh
npm ci
npm run dev           # http://localhost:4321, reloads as you edit
npm run build         # the finished site in dist/
npm run check:links   # every link must work and no page may be empty
npx playwright install chromium
npm test              # browser tests on desktop and phone sizes
```

## Tests

Every push runs `.github/workflows/site.yml`:

1. **Build.** Astro checks every content file against its schema
   (`src/content.config.ts`), so a missing title or a bad address stops the build.
2. **Link check.** Every link on every page, inside the site and outside it
   (the games, GitHub), must answer. Any dead link fails the build. Every page
   must have a heading and real text.
3. **Browser tests** (Playwright, desktop and phone): the name and every game
   show, each screenshot loads, there is no sideways scrolling, keyboard users can
   reach the Play button, every linked page exists and has content, and a wrong
   address shows the not-found page.
4. **Deploy** to GitHub Pages (only from `main`, only when the repo is public).
5. **Live check**: the same link check and browser tests run again on
   <https://karavayki.github.io/>.

The link check also runs every Monday, to catch outside links that stop working.
Screenshots from the tests go to the `ci-shots` and `live-shots` branches.

## Publish

GitHub Pages is free for public repositories. To turn it on:

1. **Settings → General → Danger Zone → Change visibility → Public.**
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
3. Run the workflow again (**Actions → Build, test and deploy → Run workflow**)
   or push any commit.

## Add a custom domain later

Because this is the user site (`karavayki.github.io`), its domain also becomes the
domain of your project sites. After this, Puppy Finds Home moves to
`https://yourdomain.com/puppy-home-web/` by itself, and the old
`karavayki.github.io/...` addresses redirect there.

1. Buy the domain.
2. At your domain seller, add DNS records:
   - For `yourdomain.com`: four `A` records to `185.199.108.153`,
     `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
     (and, if you like, four `AAAA` records to `2606:50c0:8000::153`,
     `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`).
   - For `www.yourdomain.com`: a `CNAME` record to `karavayki.github.io`.
3. Recommended first: verify the domain for your account in
   **GitHub → Settings (your profile) → Pages → Add a domain**. This stops anyone
   else from using it on GitHub.
4. In this repo: **Settings → Pages → Custom domain**, enter `yourdomain.com`,
   save, wait for the DNS check, then tick **Enforce HTTPS**.
   (With GitHub Actions deploys you set the domain here; no `CNAME` file is needed.)
5. In the code, change `SITE` in `astro.config.mjs` and the `Sitemap:` line in
   `public/robots.txt` to the new address, and change the address in
   `scripts/check-links.mjs`, `package.json` (`check:live`) and the live-check
   job in `.github/workflows/site.yml`. Change `SITE` in `src/lib/visits.ts` here and in each
   game's `visits` file too, or visits stop being counted.
6. The `play` links in `src/content/games/*.yaml` can stay as they are, because
   GitHub redirects them. Changing them to the new domain saves one redirect.

## License

MIT. Copyright (c) 2026 Andrei Kuznetsov. See [LICENSE](LICENSE).
