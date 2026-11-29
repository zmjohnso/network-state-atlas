<script lang="ts">
	import { CATEGORY_LABELS, CATEGORY_COLORS } from '$lib/types';
	import { formatDate, formatDateRange, isStale, lastHeld, timingOf, type Route } from '$lib/ways';
	import { taggedUrl, trackOutbound } from '$lib/outbound';

	export let route: Route;
	/** The visitor's date, or null before the browser has supplied it. */
	export let today: string | null;
	export let showCommunity: boolean;

	$: ({ community, way } = route);
	// Before the browser date arrives, the build date can still show what had already ended
	$: timing = timingOf(way, today ?? __BUILT_ON__);
</script>

<article class="route">
	{#if showCommunity}
		<div class="community">
			<a href="/community/{community.slug}">{community.name}</a>
			<span class="category-badge" style="background-color: {CATEGORY_COLORS[community.category]}">
				{CATEGORY_LABELS[community.category]}
			</span>
		</div>
	{/if}

	<p class="summary">{way.summary}</p>

	{#if way.start && way.end}
		<p class="when">
			{formatDateRange(way.start, way.end)}{#if way.place}&nbsp;· {way.place}{/if}
		</p>
	{:else if way.place}
		<p class="when">{way.place}</p>
	{/if}

	{#if today && timing === 'now'}
		<p class="label now">Happening now</p>
	{:else if timing === 'past' && way.end}
		<p class="label">{lastHeld(way.end)}</p>
	{/if}

	<p class="source">
		<a
			href={taggedUrl(way.url)}
			target="_blank"
			rel="noopener"
			use:trackOutbound={{ community: community.slug, kind: 'route', level: way.level }}>Source</a
		> · checked {formatDate(way.checked)}
	</p>

	{#if today && isStale(way.checked, today)}
		<p class="label">Not checked recently</p>
	{/if}
</article>

<style>
	.route {
		padding: 0.875rem;
		border: 1px solid var(--color-border);
		border-radius: 8px;
		overflow-wrap: anywhere;
	}

	.community {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		font-weight: 600;
	}

	.category-badge {
		padding: 0.125rem 0.5rem;
		color: white;
		border-radius: 4px;
		font-size: 0.6875rem;
		font-weight: 500;
	}

	p {
		margin: 0.375rem 0 0;
		font-size: 0.875rem;
	}

	.when {
		font-weight: 500;
	}

	.source {
		color: var(--color-text-muted);
		font-size: 0.8125rem;
	}

	.label {
		display: inline-block;
		margin-right: 0.5rem;
		padding: 0.125rem 0.5rem;
		background: var(--color-border);
		border-radius: 4px;
		font-size: 0.75rem;
		font-weight: 500;
	}

	.now {
		background: var(--color-primary);
		color: var(--color-bg);
	}
</style>
