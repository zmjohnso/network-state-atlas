# Click Tracking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record the clicks that send visitors to communities, tag website and route links, and count only the real site.

**Architecture:** One module, `src/lib/outbound.ts`, tags URLs and provides a Svelte action that sends an Umami event on click and middle-click. The profile page and `RouteCard` use it; the layout limits Umami to the real hostnames.

**Tech Stack:** SvelteKit 2 (static adapter), Svelte 5 in the existing `export let` / `$:` style, TypeScript, `node:test` on Node 24, Umami Cloud. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-29-click-tracking-design.md`

## Global Constraints
- Design principle: **build an app that makes exit easier.** Links never open late or stop working, destinations stay visible, and nothing about the person is recorded with a click.
- Event name `outbound-click`. Data: `community` (slug), `kind` (`website`, `twitter`, `discord`, `telegram`, `github`, `route`) and, for routes only, `level` (`online`, `try`, `stay`, `relocate`). Nothing else.
- Tag `utm_source=networkstateatlas.com` on website and route URLs only. A URL that already has `utm_source` is unchanged. `communities.json` and structured data stay untagged.
- Script tag: `data-domains="networkstateatlas.com,www.networkstateatlas.com"`.
- No `data-umami-event` attributes (they would count a click twice).
- No server, no redirect address, no new dependencies.
- Never commit Umami exports.
- No em-dashes in user-facing copy.
- Branch `click-tracking`. Do not push without asking.
- Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus
- Moving from one profile to another without a page load: the click is recorded for the community on screen (Tasks 1, 2).
- A URL with percent-encoded query text: kept byte for byte, with the tag added (Task 1).
- Umami's script arriving after the link is on screen: later clicks are counted (Task 1).
- `track` returning a rejected promise: no unhandled error (Task 1).
- A URL ending in `?` or `&`: no doubled separator (Task 1).

## Files
| File | Responsibility |
|---|---|
| `src/lib/outbound.ts` (new) | URL tagging and the click recorder |
| `src/app.d.ts` | Type for `window.umami` |
| `src/routes/community/[slug]/+page.svelte`, `src/lib/components/RouteCard.svelte` | Use them on the counted links |
| `src/routes/+layout.svelte` | `data-domains` |
| `tests/outbound.test.mjs` (new), `tests/browser/ways.check.mjs` | Logic and browser checks |
| `docs/analytics.md` (new) | Owner's note: monthly save and own-visit exclusion |

---

### Task 1: Tagging and click recording

**Files:** Create `src/lib/outbound.ts`, `tests/outbound.test.mjs`; modify `src/app.d.ts`

**Interfaces, produces:**
```ts
export type OutboundClick =
	| { community: string; kind: 'website' | 'twitter' | 'discord' | 'telegram' | 'github' }
	| { community: string; kind: 'route'; level: WayLevel };
export function taggedUrl(url: string): string; // url is a valid http(s) URL
export function trackOutbound(node: HTMLAnchorElement, click: OutboundClick): {
	update(next: OutboundClick): void;
	destroy(): void;
};
// app.d.ts, inside declare global:
// interface Window { umami?: { track(name: string, data: Record<string, string>): unknown } }
```

- [ ] **Step 1: Write the failing tests** in `tests/outbound.test.mjs`

```js
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { taggedUrl, trackOutbound } from '../src/lib/outbound.ts';

const TAG = 'utm_source=networkstateatlas.com';
let sent;
const stub = () => ({ track: (name, data) => sent.push([name, data]) });
beforeEach(() => { sent = []; globalThis.window = { umami: stub() }; });

const click = { community: 'alpha', kind: 'website' };
const fire = (node, type = 'click', button = 0) => {
	const event = new Event(type, { cancelable: true });
	Object.defineProperty(event, 'button', { value: button });
	node.dispatchEvent(event);
	return event;
};
const attach = (params = click) => {
	const node = new EventTarget();
	return { node, action: trackOutbound(node, params) };
};

test('adds the tag', () => {
	assert.equal(taggedUrl('https://example.com'), `https://example.com?${TAG}`);
	assert.equal(taggedUrl('https://example.com/a?b=1'), `https://example.com/a?b=1&${TAG}`);
	assert.equal(taggedUrl('https://example.com/a#part'), `https://example.com/a?${TAG}#part`);
	assert.equal(taggedUrl('https://example.com/#/route?x=1'), `https://example.com/?${TAG}#/route?x=1`);
});

test('keeps an existing utm_source', () => {
	const url = 'https://example.com/?utm_source=other#x';
	assert.equal(taggedUrl(url), url);
});

test('keeps encoded text as written', () => {
	assert.equal(taggedUrl('https://example.com/?q=a%20b+c'), `https://example.com/?q=a%20b+c&${TAG}`);
});

test('does not double a separator', () => {
	assert.equal(taggedUrl('https://example.com/?'), `https://example.com/?${TAG}`);
	assert.equal(taggedUrl('https://example.com/?a=1&'), `https://example.com/?a=1&${TAG}`);
});

test('records a click and a middle click', () => {
	const { node } = attach();
	fire(node);
	fire(node, 'auxclick', 1);
	assert.deepEqual(sent, [['outbound-click', click], ['outbound-click', click]]);
});

test('records the level of a route', () => {
	const route = { community: 'alpha', kind: 'route', level: 'try' };
	fire(attach(route).node);
	assert.deepEqual(sent, [['outbound-click', route]]);
});

test('ignores a right click', () => {
	fire(attach().node, 'auxclick', 2);
	assert.deepEqual(sent, []);
});

test('never cancels the link, whatever Umami does', async () => {
	const { node } = attach();
	assert.equal(fire(node).defaultPrevented, false);
	for (const umami of [undefined, { track: () => { throw new Error('blocked'); } }, { track: () => Promise.reject(new Error('offline')) }]) {
		window.umami = umami;
		assert.equal(fire(node).defaultPrevented, false);
	}
	// An unhandled rejection would fail this test
	await new Promise((resolve) => setImmediate(resolve));
});

test('counts clicks once Umami arrives late', () => {
	window.umami = undefined;
	const { node } = attach();
	window.umami = stub();
	fire(node);
	assert.equal(sent.length, 1);
});

test('follows new values and stops when removed', () => {
	const { node, action } = attach();
	const next = { community: 'beta', kind: 'github' };
	action.update(next);
	fire(node);
	action.destroy();
	fire(node);
	fire(node, 'auxclick', 1);
	assert.deepEqual(sent, [['outbound-click', next]]);
});
```

Note: `EventTarget` reports an error thrown by a listener as an uncaught exception, which fails the test.

- [ ] **Step 2: Run** `node --test tests/outbound.test.mjs`. Expected: FAIL, cannot find `src/lib/outbound.ts`.
- [ ] **Step 3: Implement** the interfaces above. Use `import type` for `WayLevel` so Node can run the file. `taggedUrl` tests for the parameter with `new URL(url).searchParams.has('utm_source')`, then inserts the tag into the original string before any `#`; do not re-serialize the URL. The action listens for `click`, and for `auxclick` with `button === 1`, reads `window.umami` at event time, and swallows both a throw and a rejected promise.
- [ ] **Step 4: Run** `npm test && npm run check`. Expected: all tests pass, 0 errors.
- [ ] **Step 5: Commit** the three files: `Add outbound link tagging and click recording`

---

### Task 2: Wire the links and count only the real site

**Files:** Modify `src/routes/community/[slug]/+page.svelte`, `src/lib/components/RouteCard.svelte`, `src/routes/+layout.svelte`, `tests/browser/ways.check.mjs`

**Interfaces, consumes:** `taggedUrl`, `trackOutbound` from `$lib/outbound` (Task 1). Usage: `use:trackOutbound={{ community: community.slug, kind: 'website' }}`.

Browser command for this task:
```bash
CHROME_BIN="$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1179/chrome-mac/headless_shell" node tests/browser/ways.check.mjs
```

- [ ] **Step 1: Run the browser command** before editing. Expected: `0 failing`. If not, stop and report.
- [ ] **Step 2: Write the failing checks** in `tests/browser/ways.check.mjs`:

In `buildSite`, add `PUBLIC_UMAMI_WEBSITE_ID: 'test-site'` to the build `env`. Give the `Current` fixture these links:
```js
links: { website: 'https://example.com', twitter: 'https://x.com/example', discord: 'https://discord.gg/example',
	telegram: 'https://t.me/example', github: 'https://github.com/example' }
```
In `main`, after `Page.enable`, keep the real Umami script out of the test:
```js
await send('Network.enable');
await send('Network.setBlockedURLs', { urls: ['*cloud.umami.is*'] });
```
Define `const TAG = '?utm_source=networkstateatlas.com';` and change the existing expected source to `` `https://example.com/current${TAG}` ``. Add this and call it after `checkProfiles()`:

```js
// Records what would be sent, and stops external links from opening once it has noted
// whether the site itself cancelled them
const watchClicks = () => js(`(() => {
	window.sent = []; window.prevented = [];
	window.umami = { track: (name, data) => window.sent.push([name, data]) };
	for (const type of ['click', 'auxclick']) window.addEventListener(type, (event) => {
		if (!event.target.closest('a[target="_blank"]')) return;
		window.prevented.push(event.defaultPrevented);
		event.preventDefault();
	});
})()`);

const fire = (selector, type = 'click', button = 0) => js(`(() => {
	window.sent = []; window.prevented = [];
	document.querySelector(${JSON.stringify(selector)}).dispatchEvent(
		new MouseEvent('${type}', { bubbles: true, cancelable: true, button: ${button} }));
	return { sent: window.sent, prevented: window.prevented };
})()`);

async function checkOutbound() {
	const expect = async (name, data, ...args) => {
		const got = await fire(...args);
		const wanted = { sent: data ? [['outbound-click', data]] : [], prevented: [false] };
		check(name, same(got, wanted), JSON.stringify(got));
	};
	const website = { community: 'current', kind: 'website' };

	await visit('/community/current');
	await watchClicks();
	await expect('the website button is counted', website, '.cta');
	for (const [i, kind] of ['website', 'twitter', 'discord', 'telegram', 'github'].entries()) {
		await expect(`the ${kind} link is counted`, { community: 'current', kind }, `.link-list a:nth-child(${i + 1})`);
	}
	await expect('a profile route is counted', { community: 'current', kind: 'route', level: 'online' }, '.route a[href*="/visit?"]');
	await expect('suggest an edit is not counted', null, '.meta a');
	await expect('a middle click is counted', website, '.cta', 'auxclick', 1);
	const right = await fire('.cta', 'auxclick', 2);
	check('a right click is not counted', right.sent.length === 0, JSON.stringify(right));

	await js(`(() => {
		const a = Object.assign(document.createElement('a'), { href: '/community/past', id: 'hop' });
		document.querySelector('main').append(a);
		a.click();
	})()`);
	await wait(1200);
	check('moving between profiles needs no page load', await js(`location.pathname === '/community/past' && Array.isArray(window.sent)`));
	await expect('a click after moving counts the new community', { community: 'past', kind: 'website' }, '.cta');

	await js(`delete window.umami`);
	await expect('a link works without Umami', null, '.cta');

	await visit('/ways-out');
	await watchClicks();
	await expect('a Ways out route is counted', { community: 'current', kind: 'route', level: 'try' },
		'section[data-level="try"] a[href*="/current?"]');

	const html = await (await fetch(`${BASE}/community/current`)).text();
	check('built website links are tagged', html.split(`href="https://example.com${TAG}"`).length === 3);
	check('built route links are tagged', html.includes(`href="https://example.com/current${TAG}"`));
	check('built social links are untagged', ['https://x.com/example', 'https://discord.gg/example', 'https://t.me/example', 'https://github.com/example']
		.every((url) => html.includes(`href="${url}"`)));
	check('structured data is untagged', html.includes('"url":"https://example.com"'));
	check('Umami counts only the real site', html.includes('data-domains="networkstateatlas.com,www.networkstateatlas.com"'));
}
```

- [ ] **Step 3: Run the browser command.** Expected: FAIL on the new counting, tagging and domain checks.
- [ ] **Step 4: Implement.** Add `use:trackOutbound` to the `.cta` button, the five `.link-list` links and the `RouteCard` source link; wrap the two website `href`s and the source `href` in `taggedUrl`. Leave `jsonLd` and the "Suggest an edit" link alone. Add `data-domains` to the Umami script tag in the layout.
- [ ] **Step 5: Run** the browser command (expected `0 failing`), then `npm run validate && npm test && npm run check && npm run build` (all succeed).
- [ ] **Step 6: Commit** the four files: `Record outbound clicks and count only the real site`

---

### Task 3: Owner's analytics note

**Files:** Create `docs/analytics.md`

- [ ] **Step 1: Write the note**, covering only:
  - Exclude your own visits: `localStorage.setItem('umami.disabled', 1)` in the console on each hostname, in each browser and device.
  - Monthly: in Umami's data settings, export a range covering the previous month. If only "last 30 days" is offered, export at least every 30 days and drop repeats: `website_event.csv` by `event_id`, `event_data.csv` by `event_id` and `data_key`, `session_data.csv` by `session_id` and `data_key`.
  - Save `website_event.csv`, `session_data.csv` and `event_data.csv` in a dated folder in private storage. Never commit them: `website_event.csv` has visitors' country, city and browser.
  - Clicks per community: in `event_data.csv`, take rows where `event_name` is `outbound-click` and `data_key` is `community`, and count by `string_value`. Rows for `kind` and `level` share the click's `event_id`.
  - History is kept for 6 months on the free plan.
- [ ] **Step 2: Verify** with `git status --short`. Expected: only `docs/analytics.md`, no `.csv` files.
- [ ] **Step 3: Commit:** `Add analytics note`

---

## After release (owner)
1. In a browser without the exclusion, click a website link and a route link on the live site.
2. Check Umami's Events page shows `outbound-click` with `community`, `kind` and `level`.
3. Export once and confirm `event_data.csv` has those rows.
