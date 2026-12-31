/**
 * Anonymous visit counting with GoatCounter (https://www.goatcounter.com): no cookies, no account, no profile.
 *
 * Only fixed words leave the page: this page's name, which kind of place the visitor came from, the screen width,
 * and marks such as "homepage/play/puppy-finds-home". Nothing at all is sent from a copy of the site on another host
 * or on your own computer, from an automated browser, or from a browser that opted out (see toggleOwnVisits). A
 * blocked or failed count changes nothing on the page. Each game carries its own copy of this counter.
 */
const COUNTER = 'https://karavayki.goatcounter.com/count';
const SITE = 'karavayki.github.io';

function counting(): boolean {
  if (location.hostname !== SITE || navigator.webdriver || window.top !== window) return false;
  try {
    return localStorage.getItem('skipgc') !== 't'; // GoatCounter's own opt-out mark, shared by every page of the site
  } catch {
    return true; // storage blocked: no opt-out to read
  }
}

/** Where the visitor came from: another site's name (never its full address), one of my own pages, or nowhere. */
function cameFrom(): string {
  if (!document.referrer) return 'direct-visit';
  const from = new URL(document.referrer);
  if (from.hostname !== SITE) return `${from.protocol}//${from.host}`;
  const page = from.pathname.split('/')[1];
  return page ? `my-site/${page}` : 'my-homepage';
}

function send(path: string, title: string, event: boolean): void {
  try {
    if (!counting()) return;
    const data = new URLSearchParams({
      p: path,
      t: title,
      r: cameFrom(),
      s: String(screen.width),
      rnd: Math.random().toString(36).slice(2, 7),
    });
    if (event) data.set('e', 'true');
    else {
      // links I share can carry a plain label, such as ?ref=linkedin; no other part of the address is read
      const own = new URLSearchParams(location.search);
      const labels = new URLSearchParams();
      for (const key of ['ref', 'utm_source', 'utm_campaign']) {
        const label = own.get(key);
        if (label && /^[a-z][a-z_-]{0,29}$/i.test(label)) labels.set(key, label);
      }
      if (String(labels)) data.set('q', `?${labels}`);
    }
    fetch(`${COUNTER}?${data}`, {
      mode: 'no-cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      keepalive: true, // a click that leaves the page is still counted
      priority: 'low',
    }).catch(() => {});
  } catch {
    /* counting must never disturb the page */
  }
}

/** Count one visit to a page, once it is really on screen (not while it waits in a background tab). */
export function countVisit(path: string, title: string): void {
  if (document.visibilityState === 'visible') return send(path, title, false);
  const seen = () => {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', seen);
    send(path, title, false);
  };
  document.addEventListener('visibilitychange', seen);
}

/** Count each press of a Play button or picture, of a "on GitHub" link, and of the links under my name. */
export function countClicks(): void {
  const clicked = (e: MouseEvent) => {
    if (e.type === 'auxclick' && e.button !== 1) return; // the middle button opens a tab; the right one opens a menu
    const link = (e.target as Element | null)?.closest?.('a');
    if (!link) return;
    const game = link.closest<HTMLElement>('[data-game]');
    if (game) {
      const name = game.querySelector('h3')?.textContent ?? '';
      const code = link.hasAttribute('data-source');
      send(`homepage/${code ? 'code' : 'play'}/${game.dataset.game}`, `Homepage: ${code ? 'code of' : 'play'} ${name}`, true);
    } else if (link.closest('.links')) {
      const name = link.textContent?.trim() ?? '';
      send(`homepage/link/${name.toLowerCase()}`, `Homepage: ${name} link`, true);
    }
  };
  document.addEventListener('click', clicked);
  document.addEventListener('auxclick', clicked);
}

/**
 * Opening the site with #toggle-goatcounter stops (or starts again) counting visits from this browser, here and in
 * every game, since they share one address. It is the same mark that GoatCounter's own script uses.
 */
export function toggleOwnVisits(): void {
  if (location.hash !== '#toggle-goatcounter') return;
  try {
    const off = localStorage.getItem('skipgc') === 't';
    if (off) localStorage.removeItem('skipgc');
    else localStorage.setItem('skipgc', 't');
    history.replaceState(null, '', location.pathname + location.search); // so a reload does not switch it back
    alert(
      off
        ? 'Visits from this browser are counted again, here and in every game.'
        : 'Visits from this browser are no longer counted, here or in any game.',
    );
  } catch {
    alert('This browser blocks site storage, so the choice could not be saved.');
  }
}
