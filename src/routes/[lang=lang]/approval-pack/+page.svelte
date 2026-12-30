<script lang="ts">
	import EnquiryForm from '$lib/components/enquiry/EnquiryForm.svelte';
	import Fact from '$lib/facts/Fact.svelte';
	import { SITE_ORIGIN } from '$lib/origin';
	import { trackClick } from '$lib/analytics';
	import { ja as t, type Cell } from './copy';
	import pdf from './pdf.json';

	const canonicalUrl = `${SITE_ORIGIN}/ja/approval-pack/`;
</script>

<svelte:head>
	<title>{t.meta.title} | Zeteoh</title>
	<meta name="description" content={t.meta.description} />
	<meta property="og:title" content={t.meta.title} />
	<meta property="og:description" content={t.meta.description} />
	<meta property="og:type" content="website" />
	<meta property="og:image" content="{SITE_ORIGIN}/og/og-default.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta property="og:url" content={canonicalUrl} />
	<link rel="canonical" href={canonicalUrl} />
</svelte:head>

{#snippet intro(section: { title: string; question: string; answer: string }, id: string)}
	<h2 {id} class="z-h2">{section.title}</h2>
	<p class="question mt-4 text-[17px] font-bold">{section.question}</p>
	<p class="mt-2 leading-[1.8]">{section.answer}</p>
{/snippet}

{#snippet table(name: string, rows: Array<{ label: string; cell: Cell }>, headers = t.headers)}
	<table aria-label={name} class="mt-6 w-full border-collapse text-left text-[15px] leading-[1.7]">
		<thead>
			<tr class="bg-z-bg-sub">
				<th scope="col" class="w-[34%]">{headers.item}</th>
				<th scope="col">{headers.content}</th>
			</tr>
		</thead>
		<tbody>
			{#each rows as { label, cell } (label)}
				<tr>
					<th scope="row">{label}</th>
					<td>
						{#if 'facts' in cell}
							{#each cell.facts as id (id)}
								<p><Fact {id} /></p>
							{/each}
						{:else}
							{cell.text}
						{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

<article class="approval-pack z-container z-section text-z-text">
	<div class="mx-auto max-w-[840px]">
		<h1 class="z-h2">{t.title}</h1>
		<p class="z-lead text-z-text-sub mt-4">{t.lead}</p>
		<div class="screen-only mt-6 flex flex-wrap gap-3">
			<a
				href="/downloads/zeteoh-approval-pack-ja.pdf"
				download
				class="z-btn z-btn-primary"
				use:trackClick={{ name: 'Pack: Download' }}
			>
				{t.download}（{Math.ceil(pdf.bytes / 1024).toLocaleString('ja-JP')} KB）
			</a>
			<button type="button" class="z-btn z-btn-secondary" onclick={() => print()}>
				{t.print}
			</button>
		</div>

		<section aria-labelledby="overview">
			{@render intro(t.overview, 'overview')}
			<h3 class="mt-6 font-bold">{t.overview.listTitle}</h3>
			<ul class="mt-2 list-disc space-y-1 pl-6">
				{#each t.overview.benefits as { label, fact } (label)}
					<li><strong>{label}</strong>：<Fact id={fact} /></li>
				{/each}
			</ul>
		</section>

		<section aria-labelledby="specs">
			{@render intro(t.specs, 'specs')}
			{@render table(t.specs.title, t.specs.rows)}
		</section>

		<section aria-labelledby="steps">
			{@render intro(t.steps, 'steps')}
			{@render table(t.steps.title, t.steps.setup)}
			<div class="keep">
				<h3 class="mt-6 font-bold">{t.steps.trialTitle}</h3>
				<ol class="mt-2 list-decimal space-y-1 pl-6">
					{#each t.steps.trial as step (step)}
						<li>{step}</li>
					{/each}
				</ol>
			</div>
		</section>

		<section aria-labelledby="data">
			{@render intro(t.data, 'data')}
			<h3 class="mt-6 font-bold">{t.data.siteTitle}</h3>
			{@render table(t.data.siteTitle, t.data.site)}
			<h3 class="mt-6 font-bold">{t.data.webTitle}</h3>
			{@render table(t.data.webTitle, t.data.web)}
			<p class="screen-only mt-3">
				<a href="/ja/privacy-policy/" class="text-z-accent-text underline">{t.data.policy}</a>
			</p>
		</section>

		<section aria-labelledby="cost">
			{@render intro(t.cost, 'cost')}
			{@render table(t.cost.title, t.cost.rows, t.cost.headers)}
		</section>

		<section aria-labelledby="contact">
			{@render intro(t.contact, 'contact')}
			{@render table(t.contact.title, t.contact.rows)}
			<div class="screen-only mt-8">
				<EnquiryForm door="quote" idPrefix="approval-pack" />
			</div>
		</section>
	</div>
</article>

<style>
	section {
		margin-top: 56px;
	}

	th,
	td {
		border: 1px solid var(--z-border);
		padding: 10px 12px;
		vertical-align: top;
	}

	/*
	 * A4 document. This stylesheet stays loaded after moving to another page, so every rule
	 * outside the article depends on the article being there, and the paper size is a named page.
	 */
	@page approval-pack {
		size: A4;
		margin: 16mm 15mm;
	}

	@media print {
		:global(body:has(.approval-pack)) {
			background: #fff;
		}

		:global(body:has(.approval-pack) :is(header, footer)),
		.screen-only {
			display: none;
		}

		.approval-pack {
			/* Light colours, also when the site is in dark mode */
			--z-text: #1a1a1c;
			--z-text-sub: #45454c;
			--z-bg-sub: #f6f6f8;
			--z-border: #b0b0b6;
			page: approval-pack;
			max-width: none;
			padding: 0;
			/* The PDF is printed from this page: same font on every machine */
			font-family: 'Noto Sans JP', sans-serif;
			font-size: 10pt;
		}

		section {
			margin-top: 9mm;
		}

		h1 {
			font-size: 17pt;
		}

		h2 {
			font-size: 14pt;
		}

		.question {
			font-size: 11pt;
		}

		table {
			/* The full width would cut off the right border */
			width: calc(100% - 1px);
			margin-top: 4mm;
			font-size: 9pt;
			line-height: 1.5;
		}

		th,
		td {
			padding: 1.5mm 2.5mm;
		}

		h2,
		h3,
		.question {
			break-after: avoid;
		}

		p,
		li,
		table,
		.keep {
			break-inside: avoid;
		}

		a::after {
			content: none;
		}
	}
</style>
