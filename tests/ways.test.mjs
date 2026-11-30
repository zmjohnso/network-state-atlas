import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as w from '../src/lib/ways.ts';
import { LEVEL_PAGES } from '../src/lib/levelPages.ts';

const route = (extra = {}) => ({ level: 'try', summary: 's', url: 'https://example.com', checked: '2026-11-28', ...extra });
const dated = (start, end) => route({ start, end });
const place = (name, ways, status = 'active') => ({ slug: name.toLowerCase(), name, status, ways });
const TODAY = '2027-03-25';
const all = [
	place('Past', [dated('2026-05-30', '2026-06-27')]),
	place('Older', [dated('2025-05-01', '2025-05-20')]),
	place('Zed', [route()]),
	place('Alpha', [route()]),
	place('Next', [dated('2027-05-01', '2027-05-28')]),
	place('Current', [dated('2027-03-23', '2027-03-30')]),
	place('Gone', [route()], 'inactive'),
	place('Empty', []),
	place('Blank', undefined, 'forming'),
	place('Dead', undefined, 'inactive')
];
const names = (list) => list.map((r) => r.community.name);

test('localDate uses the local calendar day', () => {
	assert.equal(w.localDate(new Date(2027, 2, 5, 23, 59)), '2027-03-05');
	assert.equal(w.localDate(new Date(2027, 2, 5, 0, 1)), '2027-03-05');
});
test('an edition starting or ending today is happening now', () => {
	assert.equal(w.timingOf(dated(TODAY, '2027-04-01'), TODAY), 'now');
	assert.equal(w.timingOf(dated('2027-03-01', TODAY), TODAY), 'now');
	assert.equal(w.timingOf(dated('2027-03-26', '2027-03-27'), TODAY), 'upcoming');
	assert.equal(w.timingOf(dated('2027-03-01', '2027-03-24'), TODAY), 'past');
	assert.equal(w.timingOf(route(), TODAY), 'undated');
});
test('orders current and upcoming, then undated, then most recent past', () => {
	assert.deepEqual(names(w.groupRoutes(all, TODAY).try), ['Current', 'Next', 'Alpha', 'Zed', 'Past', 'Older']);
});
test('returns all four levels, each route in its own', () => {
	const groups = w.groupRoutes([place('Two', [route({ level: 'online' }), route({ level: 'relocate' })])], TODAY);
	assert.deepEqual(Object.keys(groups), ['online', 'try', 'stay', 'relocate']);
	assert.deepEqual([groups.online.length, groups.try.length, groups.stay.length, groups.relocate.length], [1, 0, 0, 1]);
});
test('unmapped means not inactive and without routes', () => {
	assert.deepEqual(w.unmappedCommunities(all).map((c) => c.name), ['Blank', 'Empty']);
});
test('stale means checked more than 12 months ago', () => {
	assert.equal(w.isStale('2026-03-25', TODAY), false);
	assert.equal(w.isStale('2026-03-24', TODAY), true);
});
test('formats dates', () => {
	assert.equal(w.formatDate('2026-11-28'), 'Nov 28, 2026');
	assert.equal(w.formatDateRange('2027-03-23', '2027-03-30'), 'Mar 23 to 30, 2027');
	assert.equal(w.formatDateRange('2027-05-30', '2027-06-27'), 'May 30 to Jun 27, 2027');
	assert.equal(w.formatDateRange('2026-12-25', '2027-01-03'), 'Dec 25, 2026 to Jan 3, 2027');
	assert.equal(w.formatDateRange('2027-03-23', '2027-03-23'), 'Mar 23, 2027');
	assert.equal(w.lastHeld('2027-03-30'), 'Last held Mar 2027');
});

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
