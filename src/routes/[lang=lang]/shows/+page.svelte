<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { SITE_ORIGIN } from '$lib/origin';
	import { splitShows, type Show } from '$lib/shows';
	import * as copy from './copy';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const lang = $derived(page.params.lang === 'ja' ? 'ja' : 'en');
	const t = $derived(copy[lang]);
	const url = $derived(`${SITE_ORIGIN}/${lang}/shows/`);

	// The build decides first, then the visitor's clock: a show can end between two deploys.
	let clock = $state<number>();
	onMount(() => (clock = Date.now()));
	const { upcoming, past } = $derived(splitShows(data.shows, clock ?? data.builtAt));
</script>

<svelte:head>
	<title>{t.title} | Zeteoh</title>
	<meta name="description" content={t.description} />
	<meta property="og:title" content={t.title} />
	<meta property="og:description" content={t.description} />
	<meta property="og:type" content="website" />
	<meta property="og:image" content="{SITE_ORIGIN}/og/og-default.jpg" />
	<meta property="og:url" content={url} />
	<meta name="twitter:card" content="summary_large_image" />
	<link rel="canonical" href={url} />
</svelte:head>

{#snippet list(shows: Show[])}
	<ul class="mt-4 grid gap-4 md:grid-cols-2">
		{#each shows as show (show.slug)}
			<li>
				<a
					href="/{lang}/shows/{show.slug}/"
					class="border-z-border hover:bg-z-bg-sub focus-visible:outline-z-accent block h-full rounded-xl border p-5 transition-colors focus-visible:outline-2"
				>
					<h3 class="text-[18px] font-bold">{show.name}</h3>
					<p class="text-z-text-sub mt-1 text-[14px]">{show.dates}<br />{show.venue}</p>
					<p class="mt-3 text-[15px]">{show.summary}</p>
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<section class="z-container z-section text-z-text">
	<h1 class="z-h2">{t.title}</h1>
	<h2 class="mt-8 text-[20px] font-bold">{t.upcoming}</h2>
	{#if upcoming.length}
		{@render list(upcoming)}
	{:else}
		<p class="text-z-text-sub mt-4">{t.noUpcoming}</p>
	{/if}
	{#if past.length}
		<h2 class="mt-10 text-[20px] font-bold">{t.past}</h2>
		{@render list(past)}
	{/if}
</section>
