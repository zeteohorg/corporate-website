<script lang="ts">
	import { page } from '$app/stores';
	import JsonLd from '$lib/components/JsonLd.svelte';
	import { translations } from '$lib/i18n/translations';
	import { SITE_ORIGIN } from '$lib/origin';
	import { alternatesFor } from '$lib/pages/registry';
	import { breadcrumbs, organization, webPage, webSite } from '$lib/seo/jsonld';

	let { children } = $props();

	// Per-slug content routes (blog/news posts) aren't guaranteed to exist in
	// both languages, so they compute their own conditional hreflang tags in
	// their own +page.svelte instead of the registry-based ones emitted here.
	const isPerSlugContentRoute = $derived(
		$page.route.id?.includes('/blog/[slug]') || $page.route.id?.includes('/news/[slug]')
	);

	const pathWithoutLangPrefix = $derived($page.url.pathname.replace(/^\/(en|ja)/, ''));

	const lang = $derived($page.params.lang === 'ja' ? 'ja' : 'en');

	// Blog and news posts are not in the page registry: they get no WebPage or
	// BreadcrumbList here and emit their own data in their +page.svelte.
	const schemas = $derived(
		[
			organization(),
			webSite(lang),
			webPage(pathWithoutLangPrefix, lang),
			breadcrumbs(pathWithoutLangPrefix, lang)
		].filter((schema) => schema !== undefined)
	);
</script>

<svelte:head>
	{#each schemas as schema (schema['@type'])}
		<JsonLd {schema} />
	{/each}
	{#if !isPerSlugContentRoute}
		{#each alternatesFor(pathWithoutLangPrefix) as { hreflang, path } (hreflang)}
			<link rel="alternate" {hreflang} href={`${SITE_ORIGIN}${path}`} />
		{/each}
	{/if}
	{#each ['news', 'blog'] as const as section (section)}
		<link
			rel="alternate"
			type="application/rss+xml"
			title={`${translations[lang][section].title} | Zeteoh`}
			href={`${SITE_ORIGIN}/${lang}/${section}/rss.xml`}
		/>
	{/each}
</svelte:head>

{@render children?.()}
