import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateCommunities } from '../scripts/validate-data.mjs';

const valid = {
	slug: 'example',
	name: 'Example',
	category: 'popup-city',
	tagline: 'A tagline',
	description: 'A description',
	founded: 2024,
	status: 'active',
	location: { hasPhysical: true, coordinates: [10, 20], label: 'Somewhere' },
	focus: ['governance'],
	size: '100+ residents',
	links: { website: 'https://example.com' },
	joinInfo: 'Apply online',
	lastUpdated: '2026-01-31'
};

const errorsFor = (changes) => validateCommunities([{ ...valid, ...changes }]);

const rejects = (changes, pattern) => assert.match(errorsFor(changes).join('\n'), pattern);

test('accepts a valid entry', () => {
	assert.deepEqual(errorsFor({}), []);
});

test('accepts the committed dataset', () => {
	const url = new URL('../src/lib/data/communities.json', import.meta.url);
	assert.deepEqual(validateCommunities(JSON.parse(readFileSync(url, 'utf8'))), []);
});

test('rejects data that is not an array', () => {
	assert.match(validateCommunities({}).join('\n'), /array/);
});

test('rejects a missing or blank text field', () => {
	rejects({ tagline: undefined }, /example: tagline/);
	rejects({ name: '  ' }, /example: name/);
});

test('rejects duplicate slugs', () => {
	assert.match(validateCommunities([valid, valid]).join('\n'), /duplicate slug/);
});

test('rejects a slug that is not URL safe', () => {
	rejects({ slug: 'Not A Slug' }, /slug/);
});

test('rejects an unknown category or status', () => {
	rejects({ category: 'village' }, /category/);
	rejects({ status: 'paused' }, /status/);
	rejects({ category: 'toString' }, /category/);
});

test('rejects a founded year that is not an integer', () => {
	rejects({ founded: '2024' }, /founded/);
});

test('rejects a physical location without coordinates', () => {
	rejects({ location: { hasPhysical: true, label: 'Somewhere' } }, /coordinates/);
});

test('accepts a digital community without coordinates', () => {
	assert.deepEqual(errorsFor({ location: { hasPhysical: false, label: 'Online' } }), []);
});

test('rejects coordinates out of range', () => {
	rejects({ location: { hasPhysical: true, coordinates: [91, 0], label: 'x' } }, /coordinates/);
	rejects({ location: { hasPhysical: true, coordinates: [0, 181], label: 'x' } }, /coordinates/);
});

test('rejects focus that is not a list of text', () => {
	rejects({ focus: 'governance' }, /focus/);
	rejects({ focus: [1] }, /focus/);
});

test('rejects links that are not http(s) URLs', () => {
	rejects({ links: { website: 'javascript:alert(1)' } }, /links\.website/);
	rejects({ links: { twitter: 'example' } }, /links\.twitter/);
});

test('rejects a badly formatted or impossible date', () => {
	rejects({ lastUpdated: '01/31/2026' }, /lastUpdated/);
	rejects({ lastUpdated: '2026-02-30' }, /lastUpdated/);
});

test('reports a missing location or links object instead of crashing', () => {
	rejects({ location: undefined }, /location/);
	rejects({ links: undefined }, /links/);
	assert.match(validateCommunities([null]).join('\n'), /object/);
});
