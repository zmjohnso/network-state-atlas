import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../src/lib/escapeHtml.ts';

test('escapes markup characters', () => {
	assert.equal(
		escapeHtml(`<img src=x onerror="a('b')"> & more`),
		'&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt; &amp; more'
	);
});

test('leaves ordinary text, including accents, unchanged', () => {
	assert.equal(escapeHtml('Próspera / Ipê City'), 'Próspera / Ipê City');
});
