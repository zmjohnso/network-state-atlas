<svelte:head>
	<title>About | Network State Atlas</title>
	<meta name="description" content="Learn about network states and how to use this atlas." />
	<!-- Open Graph -->
	<meta property="og:title" content="About | Network State Atlas" />
	<meta property="og:description" content="Learn about network states and how to use this atlas." />
	<!-- Twitter -->
	<meta name="twitter:title" content="About | Network State Atlas" />
	<meta name="twitter:description" content="Learn about network states and how to use this atlas." />
</svelte:head>

<article class="about">
	<h1>About Network State Atlas</h1>

	<section>
		<h2>What is a Network State?</h2>
		<p>
			A network state is a highly aligned online community with a capacity for collective action
			that crowdfunds territory around the world and eventually gains diplomatic recognition from
			pre-existing states. The concept was popularized by Balaji Srinivasan in his 2022 book
			<a href="https://thenetworkstate.com" target="_blank" rel="noopener">The Network State</a>.
		</p>
		<p>
			Unlike traditional nations formed by geography and history, network states begin as digital
			communities united by shared values, then gradually acquire physical presence through
			coordinated action.
		</p>
	</section>

	<section>
		<h2>The Ecosystem</h2>
		<p>
			This atlas catalogs not just network states but the broader ecosystem of innovative
			communities experimenting with new forms of living and governance:
		</p>
		<dl>
			<dt>Network States</dt>
			<dd>Communities explicitly working toward the network state vision with diplomatic recognition as a goal.</dd>

			<dt>Network Cities</dt>
			<dd>Distributed networks of physical locations united by a shared community and purpose.</dd>

			<dt>Popup Cities</dt>
			<dd>Temporary gatherings that bring online communities together in physical space for weeks or months.</dd>

			<dt>Charter Cities</dt>
			<dd>New jurisdictions with special governance frameworks, often operating under unique legal arrangements.</dd>

			<dt>Intentional Communities</dt>
			<dd>Planned residential communities designed around shared values like sustainability or car-free living.</dd>

			<dt>Digital Communities</dt>
			<dd>Online-first communities that may not have physical presence yet but share network state aspirations.</dd>

			<dt>Special Economic Zones</dt>
			<dd>Designated areas with different regulatory frameworks to encourage innovation and investment.</dd>
		</dl>
	</section>

	<section>
		<h2>How to Use This Atlas</h2>
		<p>
			<strong>Explore the map:</strong> The home page shows all communities with physical locations.
			Click markers to see summaries and link through to full profiles.
		</p>
		<p>
			<strong>Browse the directory:</strong> Use filters to find communities by category, status,
			or search by name. The directory includes both physical and digital-only communities.
		</p>
		<p>
			<strong>Get involved:</strong> Each community profile includes information on how to join,
			visit, or learn more.
		</p>
	</section>

	<section>
		<h2>About This Project</h2>
		<p>
			Network State Atlas is an open-source project cataloging the emerging ecosystem of network
			states and related communities. Our goal is to make it easy for curious explorers to
			discover these communities and for active participants to find their tribe.
		</p>
		<p>
			<strong>Contribute:</strong> Know of a community that should be listed? Found an error?
			<a href="https://github.com/zmjohnso/network-state-atlas" target="_blank" rel="noopener">Submit an issue on GitHub</a>.
		</p>
		<p>
			<strong>Reuse:</strong> The community data is licensed under
			<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.
			Credit it as "Data from Network State Atlas (https://networkstateatlas.com), CC BY 4.0" and say
			if you changed it. The code is MIT licensed and
			<a href="https://github.com/zmjohnso/network-state-atlas" target="_blank" rel="noopener">on GitHub</a>.
			Our name and images, and communities' names, logos and own words, are not included.
		</p>
	</section>
</article>

<style>
	.about {
		max-width: 720px;
		margin: 0 auto;
		padding: 2rem 1rem;
	}

	h1 {
		font-size: 2rem;
		margin-bottom: 2rem;
	}

	section {
		margin-bottom: 2.5rem;
	}

	h2 {
		font-size: 1.25rem;
		margin-bottom: 0.75rem;
	}

	p {
		overflow-wrap: anywhere;
		line-height: 1.7;
		margin-bottom: 1rem;
	}

	dl {
		margin: 0;
	}

	dt {
		font-weight: 600;
		margin-top: 1rem;
	}

	dd {
		margin: 0.25rem 0 0 0;
		color: var(--color-text-muted);
	}
</style>
