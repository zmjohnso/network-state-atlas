// Browser checks for the ways-in screens. Builds a copy of the site with fixture data and
// drives a headless Chromium over the DevTools protocol.
// Usage: CHROME_BIN=/path/to/headless_shell node tests/browser/ways.check.mjs
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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
	place('Older', [dated('2025-05-01', '2025-05-20')]),
	place('Zed', [route()]),
	place('Alpha', [route({ summary: `Long ${LONG_WORD}` })]),
	place('Next', [dated('2027-05-01', '2027-05-28')]),
	place('Current', [
		dated('2027-03-23', '2027-03-30', { summary: 'Current village', place: 'Elsewhere', url: 'https://example.com/current' }),
		route({ level: 'online', summary: 'Current online' })
	]),
	place('Ending', [dated('2027-03-01', '2027-03-25')]),
	place('Stale', [route({ level: 'relocate', checked: '2025-01-01' })]),
	place('Gone', [route({ summary: 'Gone route' })], 'inactive'),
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
	execFileSync('npm', ['run', 'build'], { cwd: dir, stdio: 'pipe' });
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
	check('try routes are ordered', same(names, ['Ending', 'Current', 'Next', 'Alpha', 'Zed', 'Past', 'Older']), names);

	const text = (name) => tryCards.find((c) => c.name === name)?.text ?? '';
	check('Ending and Current are happening now', ['Ending', 'Current'].every((n) => text(n).includes('Happening now')), text('Ending'));
	check('Next is neither now nor past', !!text('Next') && !/Happening now|Last held/.test(text('Next')), text('Next'));
	check('Past shows when it was last held', text('Past').includes('Last held Jun 2026'), text('Past'));

	const current = tryCards.find((c) => c.name === 'Current');
	check('a card shows summary, dates, place and checked source',
		['Current village', 'Mar 23 to 30, 2027', 'Elsewhere', 'Source', 'checked Nov 28, 2026', 'Popup City'].every((part) => text('Current').includes(part)) &&
		current?.source === 'https://example.com/current', `${text('Current')} ${current?.source}`);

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
	check('without JavaScript nothing is labelled past, current or stale', response.ok && !/Happening now|Last held|Not checked recently/.test(html));
}

async function checkPhoneWidth() {
	await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 740, deviceScaleFactor: 1, mobile: false });
	for (const path of ['/', '/ways-out', '/directory']) {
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
		await checkPhoneWidth();

		const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
		check('sitemap lists /ways-out', sitemap.includes('<loc>https://networkstateatlas.com/ways-out</loc>'));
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
