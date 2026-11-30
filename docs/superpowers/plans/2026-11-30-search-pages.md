# Search Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring in people searching for a way to act: a page per commitment level, a home page that leads into routes, clearer profile titles and a real not-found page.

**Architecture:** One pure function filters open routes and one module holds level page wording. A prerendered `/ways-out/[level]` route reuses `RouteCard`; the home page adds a strip above the map; the static adapter emits `404.html` for unknown addresses.

**Tech Stack:** SvelteKit 2.53 (adapter-static), Svelte 5 in the existing `export let` / `$:` style, TypeScript, `node:test` on Node 24. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-30-search-pages-design.md`

## Global Constraints
- Design principle: **build an app that makes exit easier.**
- Never offer inactive communities or ended editions as ways in, or claim more than the data shows.
- Headings, titles, strip text and descriptions come verbatim from the spec; page titles end with ` | Network State Atlas`.
- Dates use `__BUILT_ON__` until the browser supplies today's (`localDate`).
- The one site address is `https://networkstateatlas.com`.
- No em-dashes in user-facing copy.
- Branch `search-pages`. Do not push without asking. GitHub description and topics are set only after merge.
- Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus
- An edition ending today: still counted and titled as open (Task 1).
- A visitor arriving after an edition ended but before a rebuild: counts and profile title update in the browser (Tasks 3, 4).
- A level with no routes: its link shows `(0)` and its page says `Nothing mapped here yet.` (Tasks 2, 3).
- A mistyped level or community address: the not-found page, not the home page (Task 4).
- Large text on a phone: level pages and home do not scroll sideways, and the map stays usable (Tasks 2, 3).

Browser command (all tasks):
```bash
CHROME_BIN="$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1179/chrome-mac/headless_shell" node tests/browser/ways.check.mjs
```

---

### Task 1: Open routes and level wording

**Files:** Modify `src/lib/ways.ts`, `src/lib/types.ts`, `src/routes/ways-out/+page.svelte`, `tests/ways.test.mjs`; create `src/lib/levelPages.ts`

**Interfaces, produces:**
```ts
// ways.ts: groupRoutes without ended editions
export function openRoutes(communities: Community[], today: string): Record<WayLevel, Route[]>;
// types.ts: moved from the Ways Out page, unchanged
export const LEVEL_HINTS: Record<WayLevel, string>;
// levelPages.ts
export const LEVEL_PAGES: Record<WayLevel, { heading: string; title: string; description: string }>;
```
`title` excludes the site suffix. Descriptions:
- online: `Routes for taking part online in network states, digital communities and more, each with its source and check date.`
- try: `Ways to visit or try popup cities, intentional communities and more for up to six weeks, each with its source and check date.`
- stay: `Routes for living in a community for longer than six weeks, each with its source and check date.`
- relocate: `Routes for moving to an intentional community, charter city or other new community, each with its source and check date.`

- [ ] **Step 1: Write the failing tests** in `tests/ways.test.mjs`; add the import `import { LEVEL_PAGES } from '../src/lib/levelPages.ts';`

```js
test('open routes leave out ended editions and inactive communities', () => {
	const open = w.openRoutes(all, TODAY);
	assert.deepEqual(open.try.map((r) => r.community.name), ['Current', 'Next', 'Alpha', 'Zed']);
});

test('an edition ending today is still open', () => {
	assert.equal(w.openRoutes([place('Ending', [dated('2027-03-01', TODAY)])], TODAY).try.length, 1);
});

test('every level has page wording', () => {
	assert.deepEqual(Object.keys(LEVEL_PAGES), ['online', 'try', 'stay', 'relocate']);
	assert.deepEqual(Object.values(LEVEL_PAGES).map((p) => [p.heading, p.title]), [
		['Communities you can join online', 'Join a network state or digital community online'],
		['Communities you can visit or try', 'Visit popup cities and intentional communities'],
		['Places to stay for longer than six weeks', 'Longer stays in popup cities and intentional communities'],
		['Communities you can move to', 'Move to an intentional community or charter city']
	]);
});
```
- [ ] **Step 2: Run** `npm test`. Expected: FAIL, `levelPages.ts` not found.
- [ ] **Step 3: Implement** the interfaces. Use `import type` so Node can run the files. The Ways Out page imports `LEVEL_HINTS` from `$lib/types`.
- [ ] **Step 4: Run** `npm test && npm run check`. Expected: all pass, 0 errors.
- [ ] **Step 5: Commit:** `Add open routes and level page wording`

---

### Task 2: Level pages and links to them

**Files:** Create `src/routes/ways-out/[level]/+page.ts`, `src/routes/ways-out/[level]/+page.svelte`; modify `src/routes/ways-out/+page.svelte`, `src/routes/community/[slug]/+page.svelte`, `src/routes/sitemap.xml/+server.ts`, `tests/browser/ways.check.mjs`

**Interfaces:** Consumes `LEVEL_PAGES`, `LEVEL_HINTS`, `LEVEL_LABELS`, `groupRoutes`, `localDate`, `RouteCard` (`route`, `today`, `showCommunity={true}`). `+page.ts` exports `entries` for the four levels and throws `error(404)` for any other.

Page markup: `h1` heading, hint, route cards (empty: `Nothing mapped here yet.`), then `<nav class="other-levels">` linking the other three levels by their `LEVEL_LABELS` and `All ways out` to `/ways-out`. Meta description, `og:` and `twitter:` title and description as on Ways Out. Canonical comes from the layout.

- [ ] **Step 1: Write the failing checks.** Add a fixture entry `place('Winter', [dated('2027-01-05', '2027-01-20')])` after `Past` (ended by the browser's date, upcoming at build), and update the two existing expected orders: browser `['Ending','Current','Next','Alpha','Zed','Winter','Past','Older']`, built `['winter','ending','current','next','alpha','zed','past','older']`. Add `'/ways-out/try'` to the paths in `checkPhoneWidth` and `checkLargeText`. Add and call after `checkOutbound()`:

```js
async function checkLevelPages() {
	const levels = {
		online: ['Communities you can join online', 'Join a network state or digital community online', ['Current']],
		try: ['Communities you can visit or try', 'Visit popup cities and intentional communities',
			['Ending', 'Current', 'Next', 'Alpha', 'Zed', 'Winter', 'Past', 'Older']],
		stay: ['Places to stay for longer than six weeks', 'Longer stays in popup cities and intentional communities', []],
		relocate: ['Communities you can move to', 'Move to an intentional community or charter city', ['Stale']]
	};
	const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
	for (const [level, [heading, title, names]] of Object.entries(levels)) {
		const path = `/ways-out/${level}`;
		await visit(path);
		const got = await js(`({
			h1: document.querySelector('h1')?.textContent.trim(),
			title: document.title,
			canonical: document.querySelector('link[rel="canonical"]')?.href,
			names: [...document.querySelectorAll('.route .community a')].map((a) => a.textContent.trim()),
			others: [...document.querySelectorAll('.other-levels a')].map((a) => a.getAttribute('href')),
			text: document.querySelector('main').innerText
		})`);
		check(`${path} has its heading and title`, got.h1 === heading && got.title === `${title} | Network State Atlas`, JSON.stringify(got));
		check(`${path} has its canonical address`, got.canonical === `https://networkstateatlas.com${path}`, got.canonical);
		check(`${path} lists its routes in order`, same(got.names, names), got.names);
		check(`${path} says when it is empty`, got.text.includes('Nothing mapped here yet.') === (names.length === 0), got.text);
		const others = [...Object.keys(levels).filter((l) => l !== level).map((l) => `/ways-out/${l}`), '/ways-out'];
		check(`${path} links to the other levels`, same(got.others, others), got.others);
		const html = await (await fetch(BASE + path)).text();
		check(`${path} is built with its heading`, html.includes(heading));
		check(`sitemap lists ${path}`, sitemap.includes(`<loc>https://networkstateatlas.com${path}</loc>`));
	}

	await visit('/ways-out/try');
	await watchClicks();
	const click = await fire('.route a[href*="/current?"]');
	check('a level page route is counted', same(click.sent, [['outbound-click', { community: 'current', kind: 'route', level: 'try' }]]), JSON.stringify(click));

	await visit('/ways-out');
	const headings = await js(`[...document.querySelectorAll('section[data-level] h2 a')].map((a) => a.getAttribute('href'))`);
	check('Ways Out headings link to level pages', same(headings, Object.keys(levels).map((l) => `/ways-out/${l}`)), headings);
	await visit('/community/current');
	const profile = await js(`[...document.querySelectorAll('.join h3 a')].map((a) => a.getAttribute('href'))`);
	check('profile level headings link to level pages', same(profile, ['/ways-out/online', '/ways-out/try']), profile);
}
```
- [ ] **Step 2: Run the browser command.** Expected: FAIL on the new level page, sitemap and heading link checks only.
- [ ] **Step 3: Implement.** Heading links keep the heading's text color and show an underline so they read as links. Add the four paths to `staticPages` in the sitemap (priority `0.9`, `weekly`).
- [ ] **Step 4: Run** the browser command (`0 failing`), then `npm run check && npm run build`.
- [ ] **Step 5: Commit:** `Add a page for each commitment level`

---

### Task 3: Home page strip

**Files:** Modify `src/routes/+page.svelte`, `tests/browser/ways.check.mjs` (and `src/routes/+layout.svelte` only if the layout requires it, without changing other pages)

**Interfaces:** Consumes `openRoutes`, `LEVEL_LABELS`, `localDate`. Produces `<section class="ways-strip">` with the `h1`, text and links, followed by the existing `.map-page` holding the map, filters and legend.

Title, description, `og:`, `twitter:` and the JSON-LD description use the spec's home wording. The map fills the remaining height, never below `260px`; the page scrolls when the strip leaves less. Map panels must stay below the sticky header when scrolling (`isolation: isolate` on `.map-page`).

- [ ] **Step 1: Write the failing checks.** Call after `checkLevelPages()`:

```js
async function checkHome() {
	await visit('/');
	const got = await js(`({
		h1: document.querySelector('.ways-strip h1')?.textContent.trim(),
		text: document.querySelector('.ways-strip p')?.textContent.trim(),
		links: [...document.querySelectorAll('.ways-strip a')].map((a) => [a.textContent.replace(/\\s+/g, ' ').trim(), a.getAttribute('href')]),
		title: document.title
	})`);
	check('home has its heading, text and title', got.h1 === 'Find a way out' &&
		got.text === 'Network states, popup cities and intentional communities, with sourced routes into them.' &&
		got.title === 'Network State Atlas: find a way into a new community', JSON.stringify(got));
	const links = [['Join online (1)', '/ways-out/online'], ['Try it (5)', '/ways-out/try'],
		['Stay a while (0)', '/ways-out/stay'], ['Relocate (1)', '/ways-out/relocate']];
	check('home counts only open routes of live communities', same(got.links, links), JSON.stringify(got.links));
	const built = (await (await fetch(BASE)).text()).replace(/<script[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '')
		.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
	check('without JavaScript home counts as of the build', built.includes('Find a way out') && built.includes('Try it (6)'), built);
}
```
In `checkLargeText`, add to the measured object `strip: document.querySelector('.ways-strip')?.getBoundingClientRect().toJSON()`, `box: document.querySelector('.map-page')?.getBoundingClientRect().toJSON()`, and replace the two `path === '/'` checks with:

```js
if (path === '/') {
	const { strip, box } = layout;
	check(`${name}: the strip sits between the header and the map`,
		!!strip && Math.abs(layout.map.top - strip.height) <= 1 && Math.abs(box.top - strip.bottom) <= 1, JSON.stringify(layout));
	check(`${name}: the map stays usable and reaches the bottom`,
		box.height >= 259 && layout.map.bottom <= 1 && layout.pageHeight >= -layout.map.bottom - 1, JSON.stringify(layout));
	if (font === 16) {
		check(`${name}: home fits without page scrolling`,
			Math.abs(layout.map.bottom) <= 1 && layout.pageHeight <= 1, JSON.stringify(layout));
	}
	check(`${name}: the legend stays inside the map`, layout.legendTop >= layout.map.top - 0.5, JSON.stringify(layout));
}
```
(`layout.map.top` is the map's top below the header; `layout.map.bottom` is the gap from the map's bottom to the screen bottom, negative when it runs past.)

- [ ] **Step 2: Run the browser command.** Expected: FAIL on the new home and strip checks only.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the browser command (`0 failing`), then `npm run check && npm run build`.
- [ ] **Step 5: Commit:** `Lead the home page into the ways in`

---

### Task 4: Profile titles and not-found page

**Files:** Modify `src/routes/community/[slug]/+page.svelte`, `svelte.config.js`, `tests/browser/ways.check.mjs`; create `src/routes/+error.svelte`

**Interfaces:** Consumes `openRoutes`. Titles and descriptions per the spec; open level names are `LEVEL_LABELS` values joined with `, `. Adapter `fallback: '404.html'`. The error page: `h1` `Page not found` for status 404, otherwise `Something went wrong`; links to `/`, `/ways-out`, `/directory`; title `Page not found | Network State Atlas` for 404.

- [ ] **Step 1: Write the failing checks.** `vite preview` renders unknown addresses itself, so serve the built files the way Cloudflare does. Import `createServer` from `node:http` and `existsSync, readFileSync, statSync` from `node:fs`. Add, and call as `checkProfileTitles()` and `checkNotFound(dir)`:

```js
async function checkProfileTitles() {
	const read = () => js(`[document.title, document.querySelector('meta[name="description"]').content]`);
	const expected = {
		current: ['Current: ways to join | Network State Atlas', 'Ways into Current: Join online, Try it. Current tagline'],
		winter: ['Winter | Network State Atlas', 'Winter tagline'],
		past: ['Past | Network State Atlas', 'Past tagline'],
		blank: ['Blank | Network State Atlas', 'Blank tagline'],
		gone: ['Gone | Network State Atlas', 'Gone tagline']
	};
	for (const [slug, wanted] of Object.entries(expected)) {
		await visit(`/community/${slug}`);
		const got = await read();
		check(`/community/${slug} has the right title and description`, same(got, wanted), JSON.stringify(got));
	}
	const built = await (await fetch(`${BASE}/community/winter`)).text();
	check('the built title reflects the build date', built.includes('<title>Winter: ways to join | Network State Atlas</title>'));
}

async function checkNotFound(dir) {
	const root = join(dir, 'build');
	check('the build has a not-found page', existsSync(join(root, '404.html')));
	if (!existsSync(join(root, '404.html'))) return;
	const types = { js: 'text/javascript', css: 'text/css', json: 'application/json', html: 'text/html' };
	const server = createServer((request, response) => {
		const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
		const file = [join(root, path), join(root, `${path}.html`)].find((f) => existsSync(f) && statSync(f).isFile());
		const served = file ?? join(root, '404.html');
		response.writeHead(file ? 200 : 404, { 'content-type': types[served.split('.').pop()] ?? 'application/octet-stream' });
		response.end(readFileSync(served));
	});
	await new Promise((resolve) => server.listen(PORT + 1, resolve));
	try {
		for (const path of ['/nope/deeper', '/ways-out/nope', '/community/nope']) {
			await send('Page.navigate', { url: `http://localhost:${PORT + 1}${path}` });
			await wait(1500);
			const got = await js(`({
				h1: document.querySelector('main h1')?.textContent.trim(),
				title: document.title,
				links: [...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')),
				header: !!document.querySelector('.header')
			})`);
			check(`${path} shows the not-found page`, got.h1 === 'Page not found' && got.header &&
				got.title === 'Page not found | Network State Atlas' && same(got.links, ['/', '/ways-out', '/directory']), JSON.stringify(got));
		}
	} finally {
		server.closeAllConnections();
		server.close();
	}
}
```
- [ ] **Step 2: Run the browser command.** Expected: FAIL on `current`'s title, the built winter title and the not-found page.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm run validate && npm test && npm run check && npm run build` and the browser command. Expected: all succeed, `0 failing`.
- [ ] **Step 5: Commit:** `Say ways to join in profile titles and add a not-found page`

---

## After merge
1. Check the four level pages load live and an unknown address returns status 404.
2. `gh repo edit` sets the spec's description and topics.
3. Owner submits the sitemap in Search Console.
