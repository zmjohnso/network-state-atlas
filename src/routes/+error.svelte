<script lang="ts">
	import { page } from '$app/stores';

	$: heading = $page.status === 404 ? 'Page not found' : 'Something went wrong';
</script>

<svelte:head>
	<title>{heading} | Network State Atlas</title>
</svelte:head>

<div class="error">
	<h1>{heading}</h1>
	<p>
		{$page.status === 404 ? 'There is nothing at this address.' : 'This page could not be shown.'} Try one of
		these instead:
	</p>
	<ul>
		<li><a href="/">Home</a></li>
		<li><a href="/ways-out">Ways out</a></li>
		<li><a href="/directory">Directory</a></li>
	</ul>
</div>

<style>
	.error {
		max-width: 720px;
		margin: 0 auto;
		padding: 2rem 1rem;
		overflow-wrap: anywhere;
	}

	h1 {
		margin: 0 0 0.5rem;
		font-size: 2rem;
	}
</style>
