<script lang="ts">
	import { page } from '$app/state';
	import JsonLd from '$lib/components/JsonLd.svelte';
	import { latestVideo, transcriptOf, videoObject, youtubePlayer } from '$lib/video/registry';
	import type { Video } from '$lib/video/schema';
	import { formatTime } from '$lib/video/subtitles';
	import * as copy from './copy';

	/** Shows nothing while no video is published. */
	let { video = latestVideo() }: { video?: Video } = $props();

	const lang = $derived(page.params.lang === 'ja' ? 'ja' : 'en');
	const t = $derived(copy[lang]);
	const transcript = $derived(video ? transcriptOf(video, lang) : []);
	const dates = $derived(new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }));
	const languages = { en: 'English', ja: '日本語' };
	const fill = 'absolute inset-0 size-full';

	// The player replaces the button only after a click: no request to the video host before it.
	let playing = $state(false);
	// The button that had the focus is gone
	const focus = (node: HTMLElement) => node.focus();
</script>

<svelte:head>
	{#if video}<JsonLd schema={videoObject(video, lang, transcript)} />{/if}
</svelte:head>

{#if video}
	<section aria-labelledby="demo-video-heading" class="bg-z-bg text-z-text pb-12 lg:pb-16">
		<div class="z-container">
			<p class="z-eyebrow text-z-accent-text">{t.eyebrow}</p>
			<h2 id="demo-video-heading" class="z-h2 mt-2">{video.title[lang]}</h2>
			<p class="text-z-text-sub mt-2 text-[15px]">
				{t.recorded}:
				<time datetime={video.recordedOn}>{dates.format(new Date(video.recordedOn))}</time>
			</p>

			<div class="bg-z-bg-sub relative mt-6 aspect-video overflow-hidden rounded-xl">
				{#if !playing}
					<button
						type="button"
						onclick={() => (playing = true)}
						class="group focus-visible:outline-z-accent absolute inset-0 size-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2"
					>
						<img src={video.poster} alt="" loading="lazy" class="size-full object-cover" />
						<span
							class="absolute inset-0 m-auto size-fit rounded-full bg-black/80 px-6 py-3 text-[15px] font-bold text-white group-hover:bg-black"
						>
							<span aria-hidden="true">▶</span>
							{t.play} ({formatTime(video.duration)})
						</span>
					</button>
				{:else if video.provider === 'youtube'}
					<iframe
						use:focus
						src={youtubePlayer(video.source, lang)}
						title={video.title[lang]}
						allow="autoplay; encrypted-media; picture-in-picture"
						allowfullscreen
						class={fill}
					></iframe>
				{:else}
					<!-- svelte-ignore a11y_media_has_caption -->
					<video
						use:focus
						src={video.source}
						aria-label={video.title[lang]}
						controls
						autoplay
						playsinline
						class={fill}
					>
						{#each ['en', 'ja'] as const as srclang (srclang)}
							{@const src = video.subtitles[srclang]}
							<track {src} {srclang} label={languages[srclang]} default={srclang === lang} />
						{/each}
					</video>
				{/if}
			</div>
			{#if video.provider === 'youtube'}
				<p class="text-z-text-caption mt-2 text-[13px]">{t.youtube}</p>
			{/if}

			<details class="border-z-border mt-4 rounded-xl border px-[18px]">
				<summary
					class="focus-visible:outline-z-accent min-h-11 cursor-pointer py-3 text-[15px] font-bold focus-visible:outline-2"
				>
					{t.transcript}
				</summary>
				<ol class="text-z-text-sub space-y-2 pb-4 text-[15px] leading-[1.6]">
					{#each transcript as { start, text } (start)}
						<li class="flex gap-3">
							<span class="text-z-text-caption tabular-nums">{formatTime(start)}</span>
							<span>{text}</span>
						</li>
					{/each}
				</ol>
			</details>
		</div>
	</section>
{/if}
