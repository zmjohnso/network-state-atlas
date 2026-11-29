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

const way = { level: 'try', summary: 'A week in town', url: 'https://example.com/visit', checked: '2026-11-28' };
const withWay = (changes) => ({ ways: [{ ...way, ...changes }] });

test('accepts no ways, an empty list, and a valid route', () => {
	for (const changes of [{}, { ways: [] }, withWay({})]) assert.deepEqual(errorsFor(changes), []);
});

test('rejects ways that are not a list of objects', () => {
	rejects({ ways: {} }, /ways must be a list/);
	rejects({ ways: [null] }, /ways\[0\]/);
});

test('rejects a route missing or misusing a required field', () => {
	rejects(withWay({ level: 'visit' }), /ways\[0\]\.level/);
	rejects(withWay({ level: 'toString' }), /ways\[0\]\.level/);
	rejects(withWay({ summary: ' ' }), /ways\[0\]\.summary/);
	rejects(withWay({ url: 'javascript:alert(1)' }), /ways\[0\]\.url/);
	rejects(withWay({ checked: undefined }), /ways\[0\]\.checked/);
	rejects(withWay({ place: '' }), /ways\[0\]\.place/);
});

test('rejects a field a route does not have, such as a typo', () => {
	rejects(withWay({ palce: 'Town' }), /ways\[0\]\.palce is not a known field/);
	assert.deepEqual(errorsFor(withWay({ place: 'Town' })), []);
});

test('rejects half-present, impossible or reversed dates', () => {
	rejects(withWay({ start: '2027-03-23' }), /start and end/);
	rejects(withWay({ end: '2027-03-30' }), /start and end/);
	rejects(withWay({ start: '2027-02-30', end: '2027-03-02' }), /ways\[0\]\.start/);
	rejects(withWay({ start: '2027-03-30', end: '2027-03-23' }), /end is before start/);
});

test('rejects dates on online and relocate routes', () => {
	for (const level of ['online', 'relocate']) {
		rejects(withWay({ level, start: '2027-03-01', end: '2027-03-02' }), /only try and stay/);
	}
});

test('try allows up to 42 days and stay needs more, counting both end days', () => {
	const fortyTwo = { start: '2027-03-01', end: '2027-04-11' };
	const fortyThree = { start: '2027-03-01', end: '2027-04-12' };
	assert.deepEqual(errorsFor(withWay(fortyTwo)), []);
	rejects(withWay(fortyThree), /42 days/);
	assert.deepEqual(errorsFor(withWay({ level: 'stay', ...fortyThree })), []);
	rejects(withWay({ level: 'stay', ...fortyTwo }), /42 days/);
});
