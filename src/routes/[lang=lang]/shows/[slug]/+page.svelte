<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import EnquiryForm from '$lib/components/enquiry/EnquiryForm.svelte';
	import JsonLd from '$lib/components/JsonLd.svelte';
	import { SITE_ORIGIN } from '$lib/origin';
	import { eventSchema, hasEnded } from '$lib/shows';
	import * as copy from '../copy';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const lang = $derived(page.params.lang === 'ja' ? 'ja' : 'en');
	const t = $derived(copy[lang]);
	const show = $derived(data.show);
	const urlIn = (language: string) => `${SITE_ORIGIN}/${language}/shows/${show.slug}/`;

	let clock = $state<number>();
	onMount(() => (clock = Date.now()));
	const ended = $derived(hasEnded(show, clock ?? data.builtAt));

	const linkClass =
		'focus-visible:outline-z-accent inline-flex min-h-11 items-center font-bold underline focus-visible:outline-2';
</script>

<svelte:head>
	<title>{show.name} | Zeteoh</title>
	<meta name="description" content={show.summary} />
	<meta property="og:title" content={show.name} />
	<meta property="og:description" content={show.summary} />
	<meta property="og:type" content="website" />
	<meta property="og:image" content="{SITE_ORIGIN}/og/og-default.jpg" />
	<meta property="og:url" content={urlIn(lang)} />
	<meta name="twitter:card" content="summary_large_image" />
	<link rel="canonical" href={urlIn(lang)} />
	<link rel="alternate" hreflang={lang} href={urlIn(lang)} />
	{#if data.alternateLang}
		<link rel="alternate" hreflang={data.alternateLang} href={urlIn(data.alternateLang)} />
	{/if}
	<JsonLd schema={eventSchema(show)} />
</svelte:head>

{#snippet row(label: string, value: string)}
	<div class="border-z-border grid grid-cols-[6rem_1fr] gap-3 border-b py-3">
		<dt class="font-bold">{label}</dt>
		<dd>{value}</dd>
	</div>
{/snippet}

<section class="z-container z-section text-z-text grid gap-10 lg:grid-cols-2 lg:gap-12">
	<div>
		<a href="/{lang}/shows/" class={linkClass}>{t.title}</a>
		<h1 class="z-h2 mt-2">{show.name}</h1>
		{#if ended}<p class="text-z-text-sub mt-2 text-[14px]">{t.ended}</p>{/if}
		<p class="z-lead text-z-text-sub mt-4">{show.summary}</p>

		<dl class="border-z-border mt-6 border-t text-[15px]">
			{@render row(t.dates, show.dates)}
			{@render row(t.venue, `${show.venue} / ${show.city}`)}
			{#if show.booth}{@render row(t.booth, show.booth)}{/if}
		</dl>

		<h2 class="mt-8 text-[20px] font-bold">{t.exhibits}</h2>
		<div class="prose dark:prose-invert mt-3 max-w-none">{@html data.html}</div>

		<div class="mt-6 flex flex-wrap gap-x-6">
			{#if show.news}
				<a href="/{lang}/news/{show.news}/" class={linkClass}>{t.news}</a>
			{/if}
			{#if show.officialUrl}
				<a href={show.officialUrl} rel="external" class={linkClass}>{t.official}</a>
			{/if}
		</div>
	</div>

	<EnquiryForm door="site" idPrefix="show">
		{#snippet heading()}
			<h2 class="text-[20px] font-bold">{t.contact}</h2>
		{/snippet}
	</EnquiryForm>
</section>
