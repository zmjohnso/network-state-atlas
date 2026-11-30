<script lang="ts">
	import { onMount } from 'svelte';
	import RouteCard from '$lib/components/RouteCard.svelte';
	import { LEVEL_PAGES } from '$lib/levelPages';
	import { LEVEL_HINTS, LEVEL_LABELS, type WayLevel } from '$lib/types';
	import { groupRoutes, localDate } from '$lib/ways';
	import type { PageData } from './$types';

	export let data: PageData;

	const levels = Object.entries(LEVEL_LABELS) as [WayLevel, string][];

	// Set in the browser, so a page built weeks ago does not call old dates current
	let today: string | null = null;
	onMount(() => (today = localDate(new Date())));

	$: page = LEVEL_PAGES[data.level];
	$: title = `${page.title} | Network State Atlas`;
	$: routes = groupRoutes(data.communities, today ?? __BUILT_ON__)[data.level];
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={page.description} />
	<!-- Open Graph -->
	<meta property="og:title" content={title} />
	<meta property="og:description" content={page.description} />
	<!-- Twitter -->
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={page.description} />
</svelte:head>

<div class="level">
	<header>
		<h1>{page.heading}</h1>
		<p class="hint">{LEVEL_HINTS[data.level]}</p>
	</header>

	<div class="routes">
		{#each routes as route (route.way)}
			<RouteCard {route} {today} showCommunity={true} />
		{:else}
			<p class="hint">Nothing mapped here yet.</p>
		{/each}
	</div>

	<nav class="other-levels" aria-label="Other ways out">
		{#each levels.filter(([level]) => level !== data.level) as [level, label] (level)}
			<a href="/ways-out/{level}">{label}</a>
		{/each}
		<a href="/ways-out">All ways out</a>
	</nav>
</div>

<style>
	.level {
		max-width: 720px;
		margin: 0 auto;
		padding: 2rem 1rem;
		overflow-wrap: anywhere;
	}

	h1 {
		margin: 0;
		font-size: 2rem;
	}

	.hint {
		margin: 0.5rem 0 1rem;
		color: var(--color-text-muted);
	}

	.routes {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.other-levels {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.25rem;
		margin-top: 2rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-border);
	}
</style>
