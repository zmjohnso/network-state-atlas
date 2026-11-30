<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import Map from '$lib/components/Map.svelte';
	import MapFilters from '$lib/components/MapFilters.svelte';
	import MapLegend from '$lib/components/MapLegend.svelte';
	import { LEVEL_LABELS, type CategoryType, type StatusType, type WayLevel } from '$lib/types';
	import { localDate, openRoutes } from '$lib/ways';
	import type { PageData } from './$types';

	export let data: PageData;

	const TITLE = 'Network State Atlas: find a way into a new community';
	const DESCRIPTION =
		'Find a way out: sourced routes into network states, popup cities and intentional communities.';
	const levels = Object.entries(LEVEL_LABELS) as [WayLevel, string][];

	// Set in the browser, so a page built weeks ago does not count ended editions
	let today: string | null = null;
	$: open = openRoutes(data.communities, today ?? __BUILT_ON__);

	const allCategories: CategoryType[] = [
		'network-state',
		'network-city',
		'popup-city',
		'charter-city',
		'intentional-community',
		'digital-community',
		'special-economic-zone'
	];

	let visibleCategories = new Set<CategoryType>(allCategories);
	let searchQuery = '';
	let selectedStatus: StatusType | '' = '';
	let initialized = false;

	onMount(() => {
		today = localDate(new Date());
		const params = new URLSearchParams(window.location.search);
		searchQuery = params.get('q') ?? '';
		selectedStatus = (params.get('status') as StatusType | '') ?? '';
		const catParam = params.get('categories');
		if (catParam) {
			const cats = catParam.split(',').filter((c): c is CategoryType =>
				allCategories.includes(c as CategoryType)
			);
			visibleCategories = new Set<CategoryType>(cats);
		}
		initialized = true;
	});

	function syncUrl() {
		if (!initialized || !browser) return;
		const params = new URLSearchParams();
		if (searchQuery) params.set('q', searchQuery);
		if (selectedStatus) params.set('status', selectedStatus);
		if (visibleCategories.size < allCategories.length && visibleCategories.size > 0) {
			params.set('categories', [...visibleCategories].join(','));
		}
		const qs = params.toString();
		goto(qs ? `?${qs}` : '/', { replaceState: true, keepFocus: true, noScroll: true });
	}

	function toggleCategory(category: CategoryType) {
		if (visibleCategories.has(category)) {
			visibleCategories.delete(category);
		} else {
			visibleCategories.add(category);
		}
		visibleCategories = visibleCategories;
		syncUrl();
	}

	$: searchQuery, selectedStatus, syncUrl();
</script>

<svelte:head>
	<title>{TITLE}</title>
	<meta name="description" content={DESCRIPTION} />
	<!-- Open Graph -->
	<meta property="og:title" content={TITLE} />
	<meta property="og:description" content={DESCRIPTION} />
	<!-- Twitter -->
	<meta name="twitter:title" content={TITLE} />
	<meta name="twitter:description" content={DESCRIPTION} />
	<!-- JSON-LD Structured Data -->
	{@html `<script type="application/ld+json">${JSON.stringify({
		"@context": "https://schema.org",
		"@type": "WebSite",
		"name": "Network State Atlas",
		"url": "https://networkstateatlas.com",
		"description": DESCRIPTION,
		"potentialAction": {
			"@type": "SearchAction",
			"target": "https://networkstateatlas.com/directory?q={search_term_string}",
			"query-input": "required name=search_term_string"
		}
	})}</script>`}
</svelte:head>

<div class="home">
	<section class="ways-strip">
		<h1>Find a way out</h1>
		<p>Network states, popup cities and intentional communities, with sourced routes into them.</p>
		<ul>
			{#each levels as [level, label] (level)}
				<li><a href="/ways-out/{level}">{label} ({open[level].length})</a></li>
			{/each}
		</ul>
	</section>

	<div class="map-page">
		<Map
			communities={data.communities}
			{visibleCategories}
			{searchQuery}
			{selectedStatus}
		/>
		<MapFilters
			{searchQuery}
			{selectedStatus}
			onSearch={(q) => (searchQuery = q)}
			onStatusChange={(s) => (selectedStatus = s)}
		/>
		<MapLegend {visibleCategories} onToggle={toggleCategory} />
	</div>
</div>

<style>
	/* Lets the page grow, so a short screen scrolls instead of squeezing the map away */
	:global(.main:has(> .home)) {
		display: flex;
		flex-direction: column;
	}

	.home {
		flex: 1;
		display: flex;
		flex-direction: column;
	}

	.ways-strip {
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--color-border);
		overflow-wrap: anywhere;
	}

	h1 {
		margin: 0;
		font-size: 1.25rem;
	}

	p {
		margin: 0.125rem 0 0.5rem;
		color: var(--color-text-muted);
		font-size: 0.875rem;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 0.875rem;
	}

	li a {
		display: inline-block;
		padding: 0.25rem 0.75rem;
		border: 1px solid var(--color-primary);
		border-radius: 999px;
	}

	/* Fills what is left below the strip. Isolated so its panels stay under the sticky header */
	.map-page {
		position: relative;
		flex: 1 0 260px;
		isolation: isolate;
	}

	/* Positioned, because browsers differ on percentage heights inside a flexible box */
	.map-page :global(.map-container) {
		position: absolute;
		inset: 0;
		height: auto;
		/* Without Leaflet's stylesheet, its tiles would otherwise spill down the page */
		overflow: hidden;
	}
</style>
