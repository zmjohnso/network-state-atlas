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
