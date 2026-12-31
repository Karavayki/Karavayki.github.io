import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const SHOTS = 'e2e-shots';
mkdirSync(SHOTS, { recursive: true });

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => {
    const url = new URL(r.url());
    const own = url.origin === new URL(page.url() || 'http://x').origin;
    if (own && r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  return errors;
}

test('home page shows the name, intro and every game', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page).toHaveTitle('Andrei Kuznetsov');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Andrei Kuznetsov');
  await expect(page.getByRole('heading', { name: 'Games', exact: true })).toBeVisible();

  const games = page.locator('article[data-game]');
  await expect(games).not.toHaveCount(0);
  for (const game of await games.all()) {
    const play = game.locator('[data-play]');
    await expect(play).toBeVisible();
    expect(await play.getAttribute('href')).toMatch(/^https:\/\//);
    const source = game.locator('[data-source]');
    if ((await source.count()) > 0) {
      expect(await source.getAttribute('href')).toMatch(/^https:\/\/github\.com\/Karavayki\//);
      await expect(game.locator('.star')).toContainText('a star there is always appreciated');
    }
    const img = game.locator('img');
    if ((await img.count()) > 0) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
    }
  }

  // Both games show, with links to where they are played.
  await expect(page.getByRole('link', { name: 'Play Puppy Finds Home' })).toHaveAttribute(
    'href',
    'https://karavayki.github.io/puppy-home-web/',
  );
  await expect(page.getByRole('link', { name: 'Play Cassowary Country' })).toHaveAttribute(
    'href',
    'https://karavayki.github.io/cassowary-country/',
  );
  await expect(page.getByRole('link', { name: 'Play Asteroid Fly-Through' })).toHaveAttribute(
    'href',
    'https://karavayki.github.io/asteroid-flythrough-web/',
  );
  await expect(page.getByRole('link', { name: 'Play Fantasy Tower Defense' })).toHaveAttribute(
    'href',
    'https://karavayki.github.io/fantasy-tower-defense-web/',
  );

  await page.screenshot({ path: `${SHOTS}/home-${info.project.name}.png`, fullPage: true });
  expect(errors).toEqual([]);
});

test('layout fits the screen with no sideways scrolling', async ({ page }) => {
  await page.goto('/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('keyboard users can reach the play button', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'no keyboard on phones');
  await page.goto('/');
  // Skip link, then the intro links, then the first Play button.
  const reached: string[] = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    reached.push((await page.evaluate(() => document.activeElement?.textContent?.trim())) ?? '');
  }
  expect(reached[0]).toBe('Skip to content');
  expect(reached).toContain('Play Puppy Finds Home');
});

test('every page the site links to exists and has content', async ({ page, request }) => {
  await page.goto('/');
  const origin = new URL(page.url()).origin;
  const hrefs = await page.locator('a[href]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
  // Games can live on the same host (karavayki.github.io/puppy-home-web/) but
  // are separate sites: their links are checked by the link checker instead.
  const games = await page.locator('[data-play]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
  const own = [
    ...new Set(
      hrefs
        .filter((h) => h.startsWith(origin) && !games.some((g) => h.startsWith(g)))
        .map((h) => h.split('#')[0]),
    ),
  ];
  expect(own.length).toBeGreaterThan(0);
  for (const url of own) {
    const res = await request.get(url);
    expect(res.status(), url).toBe(200);
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1 }), url).toBeVisible();
    const words = (await page.locator('main').innerText()).split(/\s+/).filter(Boolean).length;
    expect(words, url).toBeGreaterThan(8);
  }
});

test('the menu stays hidden while games are the only section', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Sections' });
  const others = await page.locator('#writing-title, #media-title').count();
  if (others === 0) await expect(nav).toHaveCount(0);
  else await expect(nav).toBeVisible();
});

test('featured games come first and older sketches sit in their own section', async ({ page }) => {
  await page.goto('/');
  const featured = page.locator('section[aria-labelledby="games-title"] article[data-game]');
  await expect(featured.first()).toHaveAttribute('data-game', 'puppy-finds-home');
  await expect(featured.nth(1)).toHaveAttribute('data-game', 'cassowary-country');
  const dev = page.locator('section[aria-labelledby="development-title"]');
  if ((await dev.count()) > 0) {
    await expect(dev.getByRole('heading', { level: 2 })).toHaveText('Games in development');
    await expect(dev.locator('article[data-game]')).not.toHaveCount(0);
    // It sits between the featured games and the older sketches.
    const order = await page.locator('main h2').allTextContents();
    expect(order.indexOf('Games in development')).toBeGreaterThan(order.indexOf('Games'));
    const sk = order.indexOf('Older game sketches');
    if (sk >= 0) expect(order.indexOf('Games in development')).toBeLessThan(sk);
  }
  const sketches = page.locator('section[aria-labelledby="sketches-title"]');
  if ((await sketches.count()) > 0) {
    await expect(sketches.getByRole('heading', { level: 2 })).toHaveText('Older game sketches');
    await expect(sketches.locator('article[data-game]')).not.toHaveCount(0);
    await expect(sketches.locator('article[data-game="puppy-finds-home"]')).toHaveCount(0);
  }
});

test('a wrong address shows the not-found page', async ({ page }, info) => {
  const res = await page.goto('/no-such-page/');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page isn't here");
  await expect(page.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
  await page.screenshot({ path: `${SHOTS}/404-${info.project.name}.png` });
});

// The visit counter, checked without counting anything: its requests are caught here and never leave the test. The
// page is opened under its public address, answered by the local build unless BASE_URL points at the live site.
async function visit(page: Page, path: string, person = true) {
  const site = 'https://karavayki.github.io/';
  const counts: URLSearchParams[] = [];
  if (!process.env.BASE_URL)
    await page.route(`${site}**`, async (route) => {
      const url = route.request().url().replace(site, 'http://localhost:4321/');
      await route.fulfill({ response: await route.fetch({ url }) });
    });
  await page.route('https://karavayki.goatcounter.com/**', (route) => {
    counts.push(new URL(route.request().url()).searchParams);
    return route.fulfill({ status: 200, body: '' });
  });
  if (person) await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
  await page.goto(site + path);
  return { counts, names: () => counts.map((c) => c.get('p')) };
}

test('visits and clicks are counted, with nothing typed in the address', async ({ page }) => {
  const { counts, names } = await visit(page, '?ref=friends&note=private-words');
  await expect.poll(names).toEqual(['/']);
  expect(counts[0].get('q')).toBe('?ref=friends');
  // keep the clicks from leaving the page
  await page.evaluate(() => addEventListener('click', (e) => e.preventDefault()));
  await page.getByRole('link', { name: 'Play Cassowary Country' }).click();
  await page.locator('[data-game="cassowary-country"] [data-source]').click();
  await page.locator('.links a').first().click();
  await expect
    .poll(names)
    .toEqual(['/', 'homepage/play/cassowary-country', 'homepage/code/cassowary-country', 'homepage/link/github']);
  for (const c of counts) expect(c.toString()).not.toContain('private');
});

test('a mistyped address is counted only as the not-found page', async ({ page }) => {
  const { counts, names } = await visit(page, 'private-words/');
  await expect.poll(() => names().length).toBe(1);
  expect(names()[0]).toMatch(/^\/404\/?$/);
  expect(counts[0].toString()).not.toContain('private');
});

test('automated browsers, and browsers switched off by their owner, are not counted', async ({ page, context }) => {
  const robot = await visit(page, '', false);
  await page.waitForTimeout(500);
  expect(robot.names()).toEqual([]);

  const own = await context.newPage();
  let said = '';
  own.on('dialog', (d) => {
    said = d.message();
    void d.accept();
  });
  const { names } = await visit(own, '#toggle-goatcounter');
  await expect.poll(() => said).toContain('no longer counted');
  await own.reload();
  await own.waitForTimeout(500);
  expect(names()).toEqual([]);
});
