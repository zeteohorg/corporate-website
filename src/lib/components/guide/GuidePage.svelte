<script lang="ts">
	import { page } from '$app/state';
	import EnquiryForm from '$lib/components/enquiry/EnquiryForm.svelte';
	import Fact from '$lib/facts/Fact.svelte';
	import { SITE_ORIGIN } from '$lib/origin';
	import * as copy from './copy';
	import { formatReviewDate, pageLink } from './guide';
	import type { GuideCell, GuideContent, GuideTable } from './types';

	let { content }: { content: GuideContent } = $props();

	const lang = $derived(page.params.lang === 'ja' ? 'ja' : 'en');
	const t = $derived(copy[lang]);
	const canonicalUrl = $derived(SITE_ORIGIN + pageLink(content.pageId, lang).href);
	const related = $derived([
		...content.related.map((id) => pageLink(id, lang)),
		...(content.posts ?? [])
	]);

	const cellClass = 'border-z-border border px-3 py-2.5 align-top';
</script>

<svelte:head>
	<title>{content.meta.title} | Zeteoh</title>
	<meta name="description" content={content.meta.description} />
	<meta property="og:title" content={content.meta.title} />
	<meta property="og:description" content={content.meta.description} />
	<meta property="og:type" content="article" />
	<meta property="og:image" content="{SITE_ORIGIN}/og/og-default.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta property="og:url" content={canonicalUrl} />
	<link rel="canonical" href={canonicalUrl} />
</svelte:head>

{#snippet cellContent(cell: GuideCell)}
	{#if typeof cell === 'string'}
		{cell}
	{:else}
		{#each cell.facts as id (id)}
			<p><Fact {id} /></p>
		{/each}
	{/if}
{/snippet}

{#snippet dataTable({ caption, headers, rows }: GuideTable)}
	<table class="mt-6 w-full border-collapse text-left text-[14px] leading-[1.7] md:text-[15px]">
		<caption class="mb-2 text-left font-bold">{caption}</caption>
		<thead>
			<tr class="bg-z-bg-sub">
				{#each headers as header (header)}
					<th scope="col" class={cellClass}>{header}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each rows as [name, ...cells] (name)}
				<tr>
					<th scope="row" class="{cellClass} w-[24%]">{name}</th>
					{#each cells as cell, i (i)}
						<td class={cellClass}>{@render cellContent(cell)}</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

<article class="z-container z-section text-z-text">
	<div class="mx-auto max-w-[840px]">
		<h1 class="z-h2">{content.title}</h1>
		<p class="mt-4 text-[17px] leading-[1.8] font-bold">{content.answer}</p>
		<p class="text-z-text-sub mt-4 text-[14px]">
			{t.reviewed}:
			<time datetime={content.reviewedOn}>{formatReviewDate(content.reviewedOn, lang)}</time>
		</p>

		{#each content.sections as { id, heading, paragraphs, list, table } (id)}
			<section aria-labelledby={id} class="mt-14">
				<h2 {id} class="z-h2">{heading}</h2>
				{#each paragraphs as paragraph (paragraph)}
					<p class="mt-4 leading-[1.8]">{paragraph}</p>
				{/each}
				{#if list}
					<svelte:element
						this={list.ordered ? 'ol' : 'ul'}
						class="mt-4 space-y-1 pl-6 leading-[1.8] {list.ordered ? 'list-decimal' : 'list-disc'}"
					>
						{#each list.items as item (item)}
							<li>{item}</li>
						{/each}
					</svelte:element>
				{/if}
				{#if table}{@render dataTable(table)}{/if}
			</section>
		{/each}

		{#if related.length}
			<nav aria-labelledby="related" class="mt-14">
				<h2 id="related" class="z-h2">{t.related}</h2>
				<ul class="mt-2">
					{#each related as { id, label, href } (id)}
						<li>
							<a
								{href}
								class="text-z-accent-text focus-visible:outline-z-accent inline-flex min-h-11 items-center underline focus-visible:outline-2"
							>
								{label}
							</a>
						</li>
					{/each}
				</ul>
			</nav>
		{/if}

		<section aria-labelledby="contact" class="mt-14">
			<h2 id="contact" class="z-h2 mb-6">{t.contact}</h2>
			<EnquiryForm door={content.door ?? 'site'} idPrefix="guide" />
		</section>
	</div>
</article>
