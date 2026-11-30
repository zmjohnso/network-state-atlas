// Browser checks for the ways-in screens. Builds a copy of the site with fixture data and
// drives a headless Chromium over the DevTools protocol.
// Usage: CHROME_BIN=/path/to/headless_shell node tests/browser/ways.check.mjs
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { validateCommunities } from '../../scripts/validate-data.mjs';

const CHROME = process.env.CHROME_BIN;
if (!CHROME) throw new Error('Set CHROME_BIN to a headless Chromium executable');

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const PORT = 4398;
const DEBUG_PORT = 9334;
const BASE = `http://localhost:${PORT}`;
const LONG_WORD = 'x'.repeat(120);
const TAG = '?utm_source=networkstateatlas.com';

const route = (extra = {}) => ({
	level: 'try', summary: 'A visit', url: 'https://example.com/visit', checked: '2026-11-28', ...extra
});
const dated = (start, end, extra = {}) => route({ start, end, ...extra });
const place = (name, ways, status = 'active', extra = {}) => ({
	slug: name.toLowerCase(), name, category: 'popup-city', tagline: `${name} tagline`,
	description: `${name} description`, founded: 2024, status,
	location: { hasPhysical: false, label: 'Somewhere' }, focus: ['testing'], size: 'Small',
	links: { website: 'https://example.com' }, joinInfo: `Join instructions for ${name}`,
	lastUpdated: '2026-11-28', ...(ways && { ways }), ...extra
});

const fixture = [
	place('Past', [dated('2026-05-30', '2026-06-27')]),
	place('Winter', [dated('2027-01-05', '2027-01-20')]),
	place('Older', [dated('2025-05-01', '2025-05-20')]),
	place('Zed', [route()]),
	place('Alpha', [route({ summary: `Long ${LONG_WORD}` })]),
	place('Next', [dated('2027-05-01', '2027-05-28')]),
	place('Current', [
		dated('2027-03-23', '2027-03-30', { summary: 'Current village', place: 'Elsewhere', url: 'https://example.com/current' }),
		route({ level: 'online', summary: 'Current online' })
	], 'active', {
		location: { hasPhysical: true, coordinates: [40, -100], label: 'There' },
		links: { website: 'https://example.com', twitter: 'https://x.com/example', discord: 'https://discord.gg/example',
			telegram: 'https://t.me/example', github: 'https://github.com/example' }
	}),
	place('Ending', [dated('2027-03-01', '2027-03-25')]),
	place('Stale', [route({ level: 'relocate', checked: '2025-01-01' })]),
	place('Gone', [route({ summary: 'Gone route' })], 'inactive', {
		location: { hasPhysical: true, coordinates: [10, 20], label: 'Here' }
	}),
	place('Empty', []),
	place('Blank', undefined, 'forming'),
	place('Dead', undefined, 'inactive')
];

let failures = 0;
const check = (name, ok, detail = '') => {
	if (!ok) failures++;
	console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` -> ${String(detail).slice(0, 200)}`}`);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function buildSite() {
	const problems = validateCommunities(fixture);
	if (problems.length) throw new Error(`Invalid fixture:\n${problems.join('\n')}`);

	const dir = mkdtempSync(join(tmpdir(), 'ways-check-'));
	const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: ROOT })
		.toString().split('\0').filter(Boolean);
	for (const file of files) {
		mkdirSync(dirname(join(dir, file)), { recursive: true });
		cpSync(join(ROOT, file), join(dir, file));
	}
	symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'));
	writeFileSync(join(dir, 'src/lib/data/communities.json'), JSON.stringify(fixture));
	// Fixed so that which fixture editions had ended at build time never depends on the real date
	execFileSync('npm', ['run', 'build'], { cwd: dir, stdio: 'pipe', env: { ...process.env, ATLAS_BUILT_ON: '2026-11-28', PUBLIC_UMAMI_WEBSITE_ID: 'test-site' } });
	return dir;
}

let socket;
let nextId = 0;
const pending = new Map();
const exceptions = [];

async function connect() {
	for (let attempt = 0; attempt < 50; attempt++) {
		try {
			const targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`)).json();
			const page = targets.find((t) => t.type === 'page');
			if (page) {
				socket = new WebSocket(page.webSocketDebuggerUrl);
				await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
				socket.onmessage = (event) => {
					const message = JSON.parse(event.data);
					if (message.method === 'Runtime.exceptionThrown') {
						exceptions.push(message.params.exceptionDetails.exception?.description);
					}
					pending.get(message.id)?.(message);
				};
				return;
			}
		} catch {
			// The browser is still starting
		}
		await wait(200);
	}
	throw new Error('Browser did not start');
}

const send = (method, params = {}) => new Promise((resolve) => {
	pending.set(++nextId, resolve);
	socket.send(JSON.stringify({ id: nextId, method, params }));
});
const js = async (expression) =>
	(await send('Runtime.evaluate', { expression, returnByValue: true })).result.result.value;
const visit = async (path) => { await send('Page.navigate', { url: BASE + path }); await wait(1200); };

const cards = (level) => js(`[...document.querySelectorAll('section[data-level="${level}"] .route')].map((card) => ({
	name: card.querySelector('a[href^="/community/"]')?.textContent.trim(),
	text: card.innerText.replace(/\\s+/g, ' '),
	source: card.querySelector('a[target="_blank"]')?.href
}))`);

async function checkWaysPage() {
	await visit('/ways-out');
	const order = await js(`[...document.querySelectorAll('section[data-level]')].map((s) => s.dataset.level)`);
	check('sections are in level order', same(order, ['online', 'try', 'stay', 'relocate']), JSON.stringify(order));

	const tryCards = await cards('try');
	const names = tryCards.map((c) => c.name);
	check('try routes are ordered', same(names, ['Ending', 'Current', 'Next', 'Alpha', 'Zed', 'Winter', 'Past', 'Older']), names);

	const text = (name) => tryCards.find((c) => c.name === name)?.text ?? '';
	check('Ending and Current are happening now', ['Ending', 'Current'].every((n) => text(n).includes('Happening now')), text('Ending'));
	check('Next is neither now nor past', !!text('Next') && !/Happening now|Last held/.test(text('Next')), text('Next'));
	check('Past shows when it was last held', text('Past').includes('Last held Jun 2026'), text('Past'));

	const current = tryCards.find((c) => c.name === 'Current');
	check('a card shows summary, dates, place and checked source',
		['Current village', 'Mar 23 to 30, 2027', 'Elsewhere', 'Source', 'checked Nov 28, 2026', 'Popup City'].every((part) => text('Current').includes(part)) &&
		current?.source === `https://example.com/current${TAG}`, `${text('Current')} ${current?.source}`);

	const stale = (await cards('relocate'))[0]?.text ?? '';
	check('an old check is flagged', stale.includes('Not checked recently'), stale);
	check('a recent check is not flagged', !text('Alpha').includes('Not checked recently'), text('Alpha'));

	const links = await js(`[...document.querySelectorAll('main a[href^="/community/"]')].map((a) => a.getAttribute('href'))`);
	check('inactive communities appear nowhere', links.length > 0 && !links.some((h) => /\/(gone|dead)$/.test(h)), links);
	const unmapped = await js(`[...document.querySelectorAll('section[data-unmapped] a')].map((a) => a.textContent.trim())`);
	check('unmapped communities are listed', same(unmapped, ['Blank', 'Empty']), unmapped);
	const stay = await js(`document.querySelector('section[data-level="stay"]')?.innerText ?? ''`);
	check('an empty section says so', stay.includes('Nothing mapped here yet.'), stay);

	const response = await fetch(`${BASE}/ways-out`);
	const html = (await response.text()).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
	const expected = ['Mar 23 to 30, 2027', 'May 1 to 28, 2027', 'May 30 to Jun 27, 2026', 'Current online',
		...['past', 'older', 'zed', 'alpha', 'next', 'current', 'ending', 'stale'].map((s) => `href="/community/${s}"`)];
	check('without JavaScript every route and date is listed', response.ok && expected.every((e) => html.includes(e)), expected.filter((e) => !html.includes(e)));
	check('without JavaScript nothing is labelled current or stale', response.ok && !/Happening now|Not checked recently/.test(html));

	const trySection = html.slice(html.indexOf('data-level="try"'), html.indexOf('data-level="stay"'));
	const builtCards = trySection.split('<article').slice(1).map((card) => ({
		slug: card.match(/href="\/community\/([a-z-]+)"/)?.[1],
		ended: card.includes('Last held')
	}));
	const builtOrder = builtCards.map((c) => c.slug);
	check('without JavaScript ended editions come last',
		same(builtOrder, ['winter', 'ending', 'current', 'next', 'alpha', 'zed', 'past', 'older']), builtOrder);
	const builtEnded = builtCards.filter((c) => c.ended).map((c) => c.slug);
	check('without JavaScript only editions ended before the build are labelled', same(builtEnded, ['past', 'older']), builtEnded);

	const pastProfile = await (await fetch(`${BASE}/community/past`)).text();
	check('without JavaScript an ended-only profile keeps its join instructions',
		pastProfile.replace(/<script[\s\S]*?<\/script>/g, '').includes('Join instructions for Past'));
}

async function checkProfiles() {
	const read = () => js(`({
		text: document.querySelector('.join')?.innerText.replace(/\\s+/g, ' ') ?? '',
		page: document.querySelector('main').innerText,
		website: [...document.querySelectorAll('.join a')].some((a) => a.textContent.includes('Visit Website'))
	})`);

	await visit('/community/current');
	const current = await read();
	const at = (part) => current.text.indexOf(part);
	check('a profile with routes lists ways in', at('Ways in') === 0, current.text);
	check('routes replace the join instructions', !!current.text && !current.page.includes('Join instructions for Current'), current.text);
	check('profile routes are in level order with level names',
		at('Join online') >= 0 && at('Join online') < at('Current online') && at('Current online') < at('Try it') && at('Try it') < at('Current village'), current.text);
	check('profile routes are dated against today', current.text.includes('Happening now'), current.text);
	check('the website button stays', current.website, current.text);

	await visit('/community/past');
	const past = await read();
	check('a profile whose routes have all ended keeps its join instructions',
		past.page.includes('Join instructions for Past') && past.text.includes('Last held Jun 2026'), past.text);

	await visit('/community/blank');
	const blank = await read();
	check('a profile without routes shows join instructions', blank.page.includes('Join instructions for Blank') && !blank.page.includes('Ways in'), blank.text);

	await visit('/community/gone');
	const gone = await read();
	check('an inactive profile shows no ways in', gone.page.includes('Inactive') && !gone.page.includes('Ways in') && !gone.page.includes('Gone route'), gone.text);
}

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

// The map's own box must fill the space given to it without depending on Leaflet's stylesheet,
// which comes from another server
async function checkMapBox() {
	const heights = () => js(`[document.querySelector('.map-page').getBoundingClientRect().height,
		document.querySelector('.map-container').getBoundingClientRect().height, document.documentElement.scrollHeight - innerHeight]`);
	const fills = ([box, map, extra]) => map >= 259 && Math.abs(box - map) <= 1 && extra <= 1;
	await visit('/');
	const normal = await heights();
	check('the map fills its space', fills(normal), JSON.stringify(normal));
	await send('Network.setBlockedURLs', { urls: ['*cloud.umami.is*', '*unpkg.com*'] });
	await visit('/');
	await wait(1000);
	const unstyled = await heights();
	check('the map keeps its size when its stylesheet fails to load', fills(unstyled), JSON.stringify(unstyled));
	await send('Network.setBlockedURLs', { urls: ['*cloud.umami.is*'] });
}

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

async function checkInactiveLabels() {
	await visit('/directory');
	const cards = await js(`Object.fromEntries([...document.querySelectorAll('.card')].map((c) => [c.querySelector('h3').textContent.trim(), c.innerText]))`);
	check('the directory card of an inactive community says so', cards.Gone?.includes('Inactive'), cards.Gone);
	check('an active directory card does not', !!cards.Current && !cards.Current.includes('Inactive'), cards.Current);

	await visit('/');
	await wait(800);
	const popups = {};
	const markers = await js(`document.querySelectorAll('.map-container .custom-marker').length`);
	for (let i = 0; i < markers; i++) {
		await js(`document.querySelectorAll('.map-container .custom-marker')[${i}].click()`);
		await wait(700);
		const popup = await js(`[document.querySelector('.popup-title')?.textContent, document.querySelector('.popup-content')?.innerText]`);
		if (popup[0]) popups[popup[0]] = popup[1];
	}
	check('the map popup of an inactive community says so', popups.Gone?.includes('Inactive'), JSON.stringify(popups));
	check('an active map popup does not', !!popups.Current && !popups.Current.includes('Inactive'), JSON.stringify(popups));
}

async function checkPhoneWidth() {
	await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 740, deviceScaleFactor: 1, mobile: false });
	for (const path of ['/', '/ways-out', '/ways-out/try', '/directory', '/about', '/submit']) {
		await visit(path);
		const layout = await js(`(() => {
			const header = document.querySelector('.header').getBoundingClientRect();
			const logo = document.querySelector('.logo').getBoundingClientRect();
			const items = [...document.querySelectorAll('.nav a, .theme-toggle')].map((el) => el.getBoundingClientRect());
			const apart = (a, b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
			return {
				width: document.documentElement.scrollWidth,
				count: items.length,
				inside: [logo, ...items].every((r) => r.left >= 0 && r.right <= 375 && r.top >= 0 && r.bottom <= header.bottom),
				apart: items.every((r) => apart(r, logo)),
				mainTop: document.querySelector('.main').getBoundingClientRect().top - header.bottom
			};
		})()`);
		check(`${path} does not scroll sideways at 375px`, layout.width <= 375, layout.width);
		check(`${path} header fits at 375px`, layout.count === 5 && layout.inside && layout.apart, JSON.stringify(layout));
		check(`${path} content starts below the header`, Math.abs(layout.mainTop) <= 1, layout.mainTop);
	}
	await send('Emulation.clearDeviceMetricsOverride');
}

// A larger default font size is a browser setting, which scales rem and em units
async function checkLargeText() {
	for (const font of [16, 24, 32]) {
		await send('Page.setFontSizes', { fontSizes: { standard: font } });
		for (const width of [375, 700, 1200]) {
			await send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
			for (const path of ['/', '/ways-out', '/ways-out/try', '/about', '/submit']) {
				await visit(path);
				const layout = await js(`(() => {
					const header = document.querySelector('.header').getBoundingClientRect();
					const items = [...document.querySelectorAll('.logo, .nav a, .theme-toggle')].map((el) => el.getBoundingClientRect());
					const apart = (a, b) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5;
					const map = document.querySelector('.map-page')?.getBoundingClientRect();
					return {
						font: getComputedStyle(document.documentElement).fontSize,
						scroll: document.documentElement.scrollWidth,
						inside: items.every((r) => r.left >= 0 && r.right <= ${width} && r.top >= header.top && r.bottom <= header.bottom + 0.5),
						apart: items.every((a, i) => items.slice(i + 1).every((b) => apart(a, b))),
						gap: document.querySelector('.main').getBoundingClientRect().top - header.bottom,
						map: map && { top: map.top - header.bottom, bottom: innerHeight - map.bottom, height: map.height },
						strip: document.querySelector('.ways-strip')?.getBoundingClientRect().toJSON(),
						box: document.querySelector('.map-page')?.getBoundingClientRect().toJSON(),
						legendTop: map && document.querySelector('.legend').getBoundingClientRect().top - header.bottom,
						pageHeight: document.documentElement.scrollHeight - innerHeight
					};
				})()`);
				const name = `${path} at ${width}px with ${font}px text`;
				check(`${name}: header holds its items without overlap`,
					layout.font === `${font}px` && layout.inside && layout.apart, JSON.stringify(layout));
				check(`${name}: nothing hides under the header or scrolls sideways`,
					Math.abs(layout.gap) <= 1 && layout.scroll <= width, JSON.stringify(layout));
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
			}
		}
	}
	await send('Page.setFontSizes', { fontSizes: { standard: 16 } });
	await send('Emulation.clearDeviceMetricsOverride');
}

async function main() {
	const dir = buildSite();
	const preview = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { cwd: dir, stdio: 'ignore', detached: true });
	const browser = spawn(CHROME, [`--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${join(dir, 'browser')}`,
		'--window-size=1200,900', 'about:blank'], { stdio: 'ignore' });
	try {
		for (let attempt = 0; attempt < 50; attempt++) {
			if (await fetch(BASE).then((r) => r.ok, () => false)) break;
			await wait(200);
		}
		await connect();
		await send('Runtime.enable');
		await send('Page.enable');
		// Keeps the real Umami script out of the test
		await send('Network.enable');
		await send('Network.setBlockedURLs', { urls: ['*cloud.umami.is*'] });
		// The site reads "today" from the browser, so pin it to 2027-03-25
		await send('Page.addScriptToEvaluateOnNewDocument', {
			source: `(() => {
				const Real = Date;
				const shift = new Real(2027, 2, 25, 12).getTime() - Real.now();
				globalThis.Date = class extends Real {
					constructor(...args) { super(...(args.length ? args : [Real.now() + shift])); }
					static now() { return Real.now() + shift; }
				};
			})()`
		});

		await checkWaysPage();
		await checkProfiles();
		await checkOutbound();
		await checkLevelPages();
		await checkHome();
		await checkMapBox();
		await checkProfileTitles();
		await checkNotFound(dir);
		await checkInactiveLabels();
		await checkPhoneWidth();
		await checkLargeText();

		const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
		check('sitemap lists /ways-out', sitemap.includes('<loc>https://networkstateatlas.com/ways-out</loc>'));
		const about = await (await fetch(`${BASE}/about`)).text();
		check('About states the data terms', ['https://creativecommons.org/licenses/by/4.0/',
			'Data from Network State Atlas (https://networkstateatlas.com), CC BY 4.0', 'MIT'].every((part) => about.includes(part)));
		const submit = await (await fetch(`${BASE}/submit`)).text();
		check('Submit states the terms', submit.includes('https://creativecommons.org/licenses/by/4.0/') &&
			['your own writing', 'you have the right to share it', 'stay with their owners'].every((part) => submit.includes(part)));
		check('no uncaught page errors', exceptions.length === 0, exceptions.join(' | '));
	} finally {
		browser.kill();
		process.kill(-preview.pid);
		await wait(500);
		rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
	}
}

await main();
console.log(`${failures} failing`);
process.exit(failures ? 1 : 0);
