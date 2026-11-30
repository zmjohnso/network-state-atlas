<script lang="ts">
	import { onMount } from 'svelte';
	import { CATEGORY_LABELS, CATEGORY_COLORS, LEVEL_LABELS, STATUS_LABELS, type WayLevel } from '$lib/types';
	import { groupRoutes, localDate, openRoutes, timingOf } from '$lib/ways';
	import { taggedUrl, trackOutbound } from '$lib/outbound';
	import MiniMap from '$lib/components/MiniMap.svelte';
	import RouteCard from '$lib/components/RouteCard.svelte';
	import type { PageData } from './$types';

	export let data: PageData;

	$: community = data.community;
	$: categoryColor = CATEGORY_COLORS[community.category];

	// Set in the browser, so a page built weeks ago does not call old dates current
	let today: string | null = null;
	onMount(() => (today = localDate(new Date())));

	// Empty for inactive communities and for those not yet mapped
	$: asOf = today ?? __BUILT_ON__;
	$: wayGroups = Object.entries(groupRoutes([community], asOf)).filter(([, routes]) => routes.length > 0);
	// Join instructions are only dropped while some route may still be open
	$: showJoinInfo = wayGroups.every(([, routes]) =>
		routes.every(({ way }) => timingOf(way, asOf) === 'past')
	);

	$: openLevels = Object.entries(openRoutes([community], asOf))
		.filter(([, routes]) => routes.length > 0)
		.map(([level]) => LEVEL_LABELS[level as WayLevel]);
	$: pageTitle = `${community.name}${openLevels.length ? ': ways to join' : ''} | Network State Atlas`;
	$: pageDescription = openLevels.length
		? `Ways into ${community.name}: ${openLevels.join(', ')}. ${community.tagline}`
		: community.tagline;

	$: editUrl = `https://github.com/zmjohnso/network-state-atlas/issues/new?${new URLSearchParams({
		title: `Edit: ${community.name}`,
		body: [
			`**Profile:** https://networkstateatlas.com/community/${community.slug}`,
			'',
			'**What should change?**',
			'',
			'**Source link:**'
		].join('\n')
	})}`;

	$: jsonLd = {
		"@context": "https://schema.org",
		"@type": "Organization",
		"name": community.name,
		"description": community.description,
		"url": community.links.website || `https://networkstateatlas.com/community/${community.slug}`,
		"foundingDate": community.founded.toString(),
		...(community.location.hasPhysical && community.location.coordinates ? {
			"location": {
				"@type": "Place",
				"geo": {
					"@type": "GeoCoordinates",
					"latitude": community.location.coordinates[0],
					"longitude": community.location.coordinates[1]
				},
				"name": community.location.label
			}
		} : {}),
		"sameAs": [
			community.links.website,
			community.links.twitter,
			community.links.discord,
			community.links.telegram,
			community.links.github
		].filter(Boolean)
	};
</script>

<svelte:head>
	<title>{pageTitle}</title>
	<meta name="description" content={pageDescription} />
	<!-- Open Graph -->
	<meta property="og:title" content={pageTitle} />
	<meta property="og:description" content={pageDescription} />
	<!-- Twitter -->
	<meta name="twitter:title" content={pageTitle} />
	<meta name="twitter:description" content={pageDescription} />
	<!-- JSON-LD Structured Data -->
	{@html `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`}
</svelte:head>

<article class="profile">
	<header class="hero">
		<span class="category-badge" style="background-color: {categoryColor}">
			{CATEGORY_LABELS[community.category]}
		</span>
		<h1>{community.name}</h1>
		<p class="tagline">{community.tagline}</p>
		<p class="status">
			{STATUS_LABELS[community.status]} · Founded {community.founded}
		</p>
	</header>

	<section class="content">
		<div class="description">
			<h2>About</h2>
			<p>{community.description}</p>
		</div>

		<div class="details">
			<h2>Details</h2>
			<dl>
				<dt>Focus Areas</dt>
				<dd>
					{#each community.focus as tag}
						<span class="tag">{tag}</span>
					{/each}
				</dd>

				<dt>Community Size</dt>
				<dd>{community.size}</dd>

				<dt>Location</dt>
				<dd>
					{#if community.location.hasPhysical}
						{community.location.label}
					{:else}
						Digital Community — {community.location.label}
					{/if}
				</dd>
				{#if community.location.hasPhysical && community.location.coordinates}
					<MiniMap
						coordinates={community.location.coordinates}
						name={community.name}
						color={categoryColor}
					/>
				{/if}
			</dl>
		</div>

		<div class="join">
			{#if wayGroups.length > 0}
				<h2>Ways in</h2>
				{#each wayGroups as [level, routes] (level)}
					<h3><a href="/ways-out/{level}">{LEVEL_LABELS[level as WayLevel]}</a></h3>
					<div class="routes">
						{#each routes as route (route.way)}
							<RouteCard {route} {today} showCommunity={false} />
						{/each}
					</div>
				{/each}
			{/if}
			{#if showJoinInfo}
				<h2 class:after-routes={wayGroups.length > 0}>Get Involved</h2>
				<p>{community.joinInfo}</p>
			{/if}
			{#if community.links.website}
				<a
					href={taggedUrl(community.links.website)}
					target="_blank"
					rel="noopener"
					class="cta"
					use:trackOutbound={{ community: community.slug, kind: 'website' }}
				>
					Visit Website →
				</a>
			{/if}
		</div>

		<div class="links">
			<h2>Links</h2>
			<div class="link-list">
				{#if community.links.website}
					<a href={taggedUrl(community.links.website)} target="_blank" rel="noopener" use:trackOutbound={{ community: community.slug, kind: 'website' }}>Website</a>
				{/if}
				{#if community.links.twitter}
					<a href={community.links.twitter} target="_blank" rel="noopener" use:trackOutbound={{ community: community.slug, kind: 'twitter' }}>Twitter</a>
				{/if}
				{#if community.links.discord}
					<a href={community.links.discord} target="_blank" rel="noopener" use:trackOutbound={{ community: community.slug, kind: 'discord' }}>Discord</a>
				{/if}
				{#if community.links.telegram}
					<a href={community.links.telegram} target="_blank" rel="noopener" use:trackOutbound={{ community: community.slug, kind: 'telegram' }}>Telegram</a>
				{/if}
				{#if community.links.github}
					<a href={community.links.github} target="_blank" rel="noopener" use:trackOutbound={{ community: community.slug, kind: 'github' }}>GitHub</a>
				{/if}
			</div>
		</div>

		<footer class="meta">
			Last updated: {community.lastUpdated} ·
			<a href={editUrl} target="_blank" rel="noopener">Suggest an edit</a>
		</footer>
	</section>
</article>

<style>
	.profile {
		max-width: 720px;
		margin: 0 auto;
		padding: 2rem 1rem;
	}

	.hero {
		margin-bottom: 2rem;
	}

	.category-badge {
		display: inline-block;
		padding: 0.25rem 0.75rem;
		color: white;
		border-radius: 4px;
		font-size: 0.75rem;
		font-weight: 500;
		margin-bottom: 0.5rem;
	}

	h1 {
		margin: 0.5rem 0;
		font-size: 2rem;
	}

	.tagline {
		font-size: 1.125rem;
		color: var(--color-text-muted);
		margin: 0;
	}

	.status {
		margin-top: 0.5rem;
		font-size: 0.875rem;
		color: var(--color-text-muted);
	}

	.content {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}

	h2 {
		font-size: 1.125rem;
		margin: 0 0 0.75rem 0;
	}

	.after-routes {
		margin-top: 1.5rem;
	}

	h3 {
		font-size: 0.9375rem;
		margin: 1rem 0 0.5rem;
	}

	h3 a {
		color: inherit;
		text-decoration: underline;
	}

	.routes {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.description p {
		margin: 0;
		line-height: 1.7;
	}

	dl {
		margin: 0;
	}

	dt {
		font-weight: 500;
		margin-bottom: 0.25rem;
	}

	dd {
		margin: 0 0 1rem 0;
		color: var(--color-text-muted);
	}

	.tag {
		display: inline-block;
		padding: 0.125rem 0.5rem;
		background: var(--color-border);
		border-radius: 4px;
		font-size: 0.875rem;
		margin-right: 0.5rem;
	}

	.cta {
		display: inline-block;
		margin-top: 0.75rem;
		padding: 0.625rem 1.25rem;
		background: var(--color-primary);
		color: white;
		border-radius: 6px;
		font-weight: 500;
	}

	.cta:hover {
		background: var(--color-primary-hover);
		text-decoration: none;
	}

	.link-list {
		display: flex;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.meta {
		font-size: 0.875rem;
		color: var(--color-text-muted);
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
	}
</style>
