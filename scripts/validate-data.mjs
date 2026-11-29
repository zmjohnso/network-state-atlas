import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATEGORY_LABELS, STATUS_LABELS } from '../src/lib/types.ts';

const DATA_FILE = fileURLToPath(new URL('../src/lib/data/communities.json', import.meta.url));
const TEXT_FIELDS = ['name', 'tagline', 'description', 'size', 'joinInfo'];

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
