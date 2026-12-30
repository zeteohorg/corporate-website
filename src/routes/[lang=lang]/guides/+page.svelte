<script lang="ts">
	import { pageLink } from '$lib/components/guide/guide';
	import { SITE_ORIGIN } from '$lib/origin';
	import { ja as t } from './copy';

	let { data } = $props();

	const canonicalUrl = SITE_ORIGIN + pageLink('guides', 'ja').href;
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

<div class="z-container z-section text-z-text">
	<div class="mx-auto max-w-[840px]">
		<h1 class="z-h2">{t.title}</h1>
		<p class="mt-4 leading-[1.8]">{t.intro}</p>

		<ul class="border-z-border mt-10 border-t">
			{#each data.guides as { id, href, title, answer } (id)}
				<li class="border-z-border border-b py-8">
					<h2 class="text-[18px] leading-[1.6] font-bold md:text-[20px]">
						<a
							{href}
							class="text-z-accent-text focus-visible:outline-z-accent underline focus-visible:outline-2 focus-visible:outline-offset-2"
						>
							{title}
						</a>
					</h2>
					<p class="mt-3 leading-[1.8]">{answer}</p>
				</li>
			{/each}
		</ul>
	</div>
</div>
