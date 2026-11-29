import type { WayLevel } from './types';

export type OutboundClick =
	| { community: string; kind: 'website' | 'twitter' | 'discord' | 'telegram' | 'github' }
	| { community: string; kind: 'route'; level: WayLevel };

/** The URL with a tag that lets the community see the visit came from the atlas. */
export function taggedUrl(url: string): string {
	if (new URL(url).searchParams.has('utm_source')) return url;

	// Added to the text as written, because re-serializing the URL could change its encoding
	const hashAt = url.indexOf('#');
	const end = hashAt === -1 ? url.length : hashAt;
	const base = url.slice(0, end);
	const separator = /[?&]$/.test(base) ? '' : base.includes('?') ? '&' : '?';
	return `${base}${separator}utm_source=networkstateatlas.com${url.slice(end)}`;
}

/** Svelte action that records a click or middle-click without ever touching the link itself. */
export function trackOutbound(node: HTMLAnchorElement, click: OutboundClick) {
	let current = click;

	function record() {
		try {
			// Read at click time, since Umami's script may load late or be blocked
			Promise.resolve(window.umami?.track('outbound-click', { ...current })).catch(() => {});
		} catch {
			// A failed record must not affect the visitor
		}
	}
	function recordMiddle(event: MouseEvent) {
		if (event.button === 1) record();
	}

	node.addEventListener('click', record);
	node.addEventListener('auxclick', recordMiddle);

	return {
		update(next: OutboundClick) {
			current = next;
		},
		destroy() {
			node.removeEventListener('click', record);
			node.removeEventListener('auxclick', recordMiddle);
		}
	};
}
