// Fails if any link on the site is dead: pages, images, the game links and
// every outside address. Also fails if a built page has no real content.
//
//   node scripts/check-links.mjs            checks the built site in dist/
//   node scripts/check-links.mjs <url>      checks a live site, for example
//                                           https://karavayki.github.io/
import { LinkChecker } from 'linkinator';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const target = process.argv[2] ?? 'dist';
const live = /^https?:\/\//.test(target);

// The site's own address only answers once Pages is on, so while checking the
// local build, skip links to the site's own home page and sitemap. They are
// checked by the live check after each deploy. Everything else, including the
// games that live under the same host, is always checked.
const SELF = /^https:\/\/karavayki\.github\.io\/(sitemap-index\.xml)?$/;

const checker = new LinkChecker();
const broken = [];
checker.on('link', (r) => {
  if (r.state === 'BROKEN') broken.push(r);
});

const result = await checker.check({
  path: target,
  recurse: true,
  concurrency: 8,
  timeout: 20000,
  retry: true,
  retryErrors: true,
  retryErrorsCount: 3,
  checkFragments: true,
  linksToSkip: live ? [] : [SELF.source],
});

const checked = result.links.filter((l) => l.state === 'OK').length;
console.log(`Checked ${result.links.length} links in ${target}: ${checked} OK, ${broken.length} broken.`);
for (const b of broken) console.error(`  BROKEN ${b.status ?? ''} ${b.url}  (on ${b.parent})`);

// No empty pages: every built HTML page must have a heading and some text.
const empty = [];
if (!live) {
  const pages = (await readdir(target, { recursive: true })).filter((f) => f.endsWith('.html'));
  for (const f of pages) {
    const html = await readFile(join(target, f), 'utf8');
    const main = html.match(/<main[^>]*>([\s\S]*)<\/main>/)?.[1] ?? '';
    const text = main.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
    const words = text.split(/\s+/).filter(Boolean).length;
    if (!/<h1[\s>]/.test(main) || words < 8) empty.push(`${f} (${words} words)`);
  }
  console.log(`Checked ${pages.length} pages for content: ${pages.length - empty.length} OK.`);
  for (const e of empty) console.error(`  EMPTY ${e}`);
}

if (!result.passed || broken.length || empty.length) process.exit(1);
