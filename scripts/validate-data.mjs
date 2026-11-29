import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATEGORY_LABELS, LEVEL_LABELS, STATUS_LABELS } from '../src/lib/types.ts';

const DATA_FILE = fileURLToPath(new URL('../src/lib/data/communities.json', import.meta.url));
const TEXT_FIELDS = ['name', 'tagline', 'description', 'size', 'joinInfo'];
// Longest temporary route that counts as "try" rather than "stay", counting both end days
const TRY_MAX_DAYS = 42;
const WAY_FIELDS = ['level', 'summary', 'url', 'checked', 'start', 'end', 'place'];

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value) => typeof value === 'string' && value.trim() !== '';

function isDate(value) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	// Round-tripping rejects dates such as 2026-02-30
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function isCoordinates(value) {
	return (
		Array.isArray(value) &&
		value.length === 2 &&
		value.every(Number.isFinite) &&
		Math.abs(value[0]) <= 90 &&
		Math.abs(value[1]) <= 180
	);
}

function isWebUrl(value) {
	return typeof value === 'string' && /^https?:\/\//.test(value) && URL.canParse(value);
}

function checkWay(way, name, fail) {
	if (!isObject(way)) {
		fail(`${name} must be an object`);
		return;
	}

	for (const key of Object.keys(way)) {
		if (!WAY_FIELDS.includes(key)) fail(`${name}.${key} is not a known field`);
	}

	const { level, summary, url, checked, start, end, place } = way;
	if (!Object.hasOwn(LEVEL_LABELS, level)) fail(`${name}.level is unknown: "${level}"`);
	if (!isText(summary)) fail(`${name}.summary must be non-empty text`);
	if (!isWebUrl(url)) fail(`${name}.url must be an http(s) URL`);
	if (!isDate(checked)) fail(`${name}.checked must be a real date as YYYY-MM-DD`);
	if (place !== undefined && !isText(place)) fail(`${name}.place must be non-empty text`);

	if (start === undefined && end === undefined) return;
	if (start === undefined || end === undefined) {
		fail(`${name} needs both start and end, or neither`);
	} else if (level !== 'try' && level !== 'stay') {
		fail(`${name}: only try and stay routes can have dates`);
	} else if (!isDate(start) || !isDate(end)) {
		if (!isDate(start)) fail(`${name}.start must be a real date as YYYY-MM-DD`);
		if (!isDate(end)) fail(`${name}.end must be a real date as YYYY-MM-DD`);
	} else if (end < start) {
		fail(`${name}: end is before start`);
	} else {
		const days = (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1;
		if (level === 'try' && days > TRY_MAX_DAYS) {
			fail(`${name}: try routes last at most ${TRY_MAX_DAYS} days, this is ${days}`);
		}
		if (level === 'stay' && days <= TRY_MAX_DAYS) {
			fail(`${name}: stay routes last more than ${TRY_MAX_DAYS} days, this is ${days}`);
		}
	}
}

/** Returns a list of problems; an empty list means the data is valid. */
export function validateCommunities(communities) {
	if (!Array.isArray(communities)) return ['data must be an array of communities'];

	const errors = [];
	const slugs = new Set();

	communities.forEach((c, index) => {
		if (!isObject(c)) {
			errors.push(`entry ${index}: must be an object`);
			return;
		}

		const fail = (message) => errors.push(`${c.slug || `entry ${index}`}: ${message}`);

		if (typeof c.slug !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug)) {
			fail('slug must be lowercase letters, numbers and hyphens');
		} else if (slugs.has(c.slug)) {
			fail('duplicate slug');
		}
		slugs.add(c.slug);

		for (const field of TEXT_FIELDS) {
			if (!isText(c[field])) fail(`${field} must be non-empty text`);
		}

		if (!Object.hasOwn(CATEGORY_LABELS, c.category)) fail(`unknown category "${c.category}"`);
		if (!Object.hasOwn(STATUS_LABELS, c.status)) fail(`unknown status "${c.status}"`);
		if (!Number.isInteger(c.founded)) fail('founded must be a whole year');
		if (!isDate(c.lastUpdated)) fail('lastUpdated must be a real date as YYYY-MM-DD');
		if (!Array.isArray(c.focus) || !c.focus.every(isText)) fail('focus must be a list of text');

		if (c.ways !== undefined) {
			if (!Array.isArray(c.ways)) fail('ways must be a list');
			else c.ways.forEach((way, i) => checkWay(way, `ways[${i}]`, fail));
		}

		if (!isObject(c.location)) {
			fail('location must be an object');
		} else {
			const { hasPhysical, coordinates, label } = c.location;
			if (typeof hasPhysical !== 'boolean') fail('location.hasPhysical must be true or false');
			if (!isText(label)) fail('location.label must be non-empty text');
			if ((hasPhysical || coordinates !== undefined) && !isCoordinates(coordinates)) {
				fail('location.coordinates must be [latitude, longitude] within range');
			}
		}

		if (!isObject(c.links)) {
			fail('links must be an object');
		} else {
			for (const [key, url] of Object.entries(c.links)) {
				if (!isWebUrl(url)) fail(`links.${key} must be an http(s) URL`);
			}
		}
	});

	return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const file = process.argv[2] ?? DATA_FILE;
	const communities = JSON.parse(readFileSync(file, 'utf8'));
	const errors = validateCommunities(communities);

	if (errors.length > 0) {
		console.error(errors.join('\n'));
		process.exit(1);
	}
	console.log(`${communities.length} communities are valid`);
}
