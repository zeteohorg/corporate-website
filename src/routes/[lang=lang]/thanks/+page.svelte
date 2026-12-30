<script lang="ts">
	import { page } from '$app/state';
	import { copy } from './copy';

	const lang = $derived(page.params.lang === 'ja' ? 'ja' : 'en');
	const t = $derived(copy[lang]);
</script>

<svelte:head>
	<title>{t.title} | Zeteoh</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="z-container z-section text-z-text text-center">
	<h1 class="z-h2">{t.title}</h1>
	<p class="z-lead text-z-text-sub mt-4">{t.body}</p>
	<div class="mt-8 flex flex-wrap justify-center gap-3">
		<a href="/{lang}/" class="z-btn z-btn-primary">{t.home}</a>
		<a href="/{lang}/news/" class="z-btn z-btn-secondary">{t.news}</a>
	</div>
</section>
