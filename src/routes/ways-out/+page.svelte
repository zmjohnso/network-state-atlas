<script lang="ts">
	import { onMount } from 'svelte';
	import RouteCard from '$lib/components/RouteCard.svelte';
	import { LEVEL_LABELS, type WayLevel } from '$lib/types';
	import { groupRoutes, localDate, unmappedCommunities } from '$lib/ways';
	import type { PageData } from './$types';

	export let data: PageData;

	const DESCRIPTION = 'Find a way out: routes into new communities, grouped by how much they ask of you.';
	const LEVEL_HINTS: Record<WayLevel, string> = {
		online: 'Take part without going anywhere',
		try: 'Visit for up to six weeks',
		stay: 'Live there for longer than six weeks',
		relocate: 'Move with no end date'
	};
	const levels = Object.entries(LEVEL_LABELS) as [WayLevel, string][];

	// Set in the browser, so a page built weeks ago does not call old dates current
	let today: string | null = null;
	onMount(() => (today = localDate(new Date())));

	$: groups = groupRoutes(data.communities, today ?? __BUILT_ON__);
	$: unmapped = unmappedCommunities(data.communities);
</script>

<svelte:head>
	<title>Ways Out | Network State Atlas</title>
	<meta name="description" content={DESCRIPTION} />
	<!-- Open Graph -->
	<meta property="og:title" content="Ways Out | Network State Atlas" />
	<meta property="og:description" content={DESCRIPTION} />
	<!-- Twitter -->
	<meta name="twitter:title" content="Ways Out | Network State Atlas" />
	<meta name="twitter:description" content={DESCRIPTION} />
</svelte:head>

<div class="ways">
	<header class="page-header">
		<h1>Ways Out</h1>
		<p>Where could you go? Pick how much you are ready to commit. Every route links to its source.</p>
	</header>

	<div class="levels">
		{#each levels as [level, label]}
			<section data-level={level}>
				<h2>{label}</h2>
				<p class="hint">{LEVEL_HINTS[level]}</p>
				<div class="routes">
					{#each groups[level] as route (route.way)}
						<RouteCard {route} {today} showCommunity={true} />
					{:else}
						<p class="hint">Nothing mapped here yet.</p>
					{/each}
				</div>
			</section>
		{/each}
	</div>

	{#if unmapped.length > 0}
		<section class="unmapped" data-unmapped>
			<h2>Not yet mapped</h2>
			<p class="hint">We have not checked how to get into these yet.</p>
			<ul>
				{#each unmapped as community (community.slug)}
					<li><a href="/community/{community.slug}">{community.name}</a></li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

<style>
	.ways {
		max-width: 1200px;
		margin: 0 auto;
		padding: 2rem 1rem;
	}

	.page-header {
		margin-bottom: 2rem;
	}

	h1 {
		margin: 0;
		font-size: 2rem;
	}

	.page-header p {
		margin: 0.5rem 0 0;
		color: var(--color-text-muted);
	}

	h2 {
		margin: 0;
		font-size: 1.125rem;
	}

	.hint {
		margin: 0.25rem 0 0.75rem;
		font-size: 0.875rem;
		color: var(--color-text-muted);
	}

	.levels {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 1rem;
		align-items: start;
	}

	.routes {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.unmapped {
		margin-top: 2.5rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-border);
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 0.875rem;
	}

	@media (max-width: 767px) {
		.levels {
			grid-template-columns: minmax(0, 1fr);
			gap: 2rem;
		}
	}
</style>
