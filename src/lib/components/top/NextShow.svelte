<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { splitShows, type Show } from '$lib/shows';

	/** Every show that had not ended at build time. */
	let { shows }: { shows: Show[] } = $props();

	const copy = {
		en: { eyebrow: 'MEET US', booth: 'Booth', link: 'See the show details →' },
		ja: { eyebrow: '次回の展示会', booth: '小間番号', link: '展示会の詳細を見る →' }
	};
	const lang = $derived(page.params.lang === 'ja' ? 'ja' : 'en');
	const t = $derived(copy[lang]);

	// The visitor's clock decides, so the block does not go stale between deploys. While
	// prerendering there is no clock to ask: nothing in the list had ended yet.
	let clock = $state(0);
	onMount(() => (clock = Date.now()));
	const show = $derived(splitShows(shows, clock).upcoming.at(0));
</script>

{#if show}
	<section aria-labelledby="next-show-heading" class="bg-z-bg text-z-text pb-12 lg:pb-16">
		<div class="z-container">
			<div class="border-z-accent rounded-xl border-[1.5px] p-[18px] md:p-7">
				<p class="z-eyebrow text-z-accent-text">{t.eyebrow}</p>
				<h2 id="next-show-heading" class="mt-2 text-[20px] font-bold">{show.name}</h2>
				<p class="text-z-text-sub mt-2 text-[15px]">
					<time datetime={show.start}>{show.dates}</time><br />
					{show.venue}
					{#if show.booth}<br />{t.booth}: {show.booth}{/if}
				</p>
				<a
					href="/{lang}/shows/{show.slug}/"
					class="focus-visible:outline-z-accent mt-2 inline-flex min-h-11 items-center text-[15px] font-bold hover:underline focus-visible:outline-2"
				>
					{t.link}
				</a>
			</div>
		</div>
	</section>
{/if}
