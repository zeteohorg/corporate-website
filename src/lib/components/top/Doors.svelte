<script lang="ts">
	import { page } from '$app/state';
	import { trackClick } from '$lib/analytics';
	import { TOP_EVENTS, TOP_LINKS } from '$lib/config/top';
	import { navGroups } from '$lib/pages/registry';
	import * as copy from './copy';

	const lang = $derived((page.params.lang ?? 'en') as keyof typeof copy);
	const t = $derived(copy[lang]);
	const places = $derived(navGroups(lang).find(({ group }) => group === 'places')?.items ?? []);

	const cardClass = 'border-z-border flex flex-col rounded-xl border p-[18px] md:p-7';
	const titleClass = 'text-[18px] leading-normal font-bold md:text-[20px]';
	const bodyClass = 'text-z-text-sub mt-2 text-[14px] leading-[1.6] md:text-[15px]';
	const linkClass =
		'focus-visible:outline-z-accent inline-flex min-h-11 items-center text-[15px] font-bold hover:underline focus-visible:outline-2';
</script>

<section aria-labelledby="doors-heading" class="bg-z-bg text-z-text pt-4 pb-12 lg:pb-16">
	<div class="z-container">
		<p class="z-eyebrow text-z-accent-text">{t.eyebrow}</p>
		<h2 id="doors-heading" class="z-h2 mt-2">{t.title}</h2>

		<div class="mt-6 grid gap-4 md:grid-cols-2 lg:mt-8">
			<div class={cardClass}>
				<h3 class={titleClass}>{t.site.title}</h3>
				<p class={bodyClass}>{t.site.body}</p>
				<ul class="mt-auto flex flex-wrap gap-x-6 pt-4">
					{#each places as { id, label, href } (id)}
						<li>
							<a
								{href}
								class={linkClass}
								use:trackClick={{ name: TOP_EVENTS.doorClick, props: { door: 'site' } }}
							>
								{label} →
							</a>
						</li>
					{/each}
				</ul>
			</div>
			<div class={cardClass}>
				<h3 class={titleClass}>{t.embed.title}</h3>
				<p class={bodyClass}>{t.embed.body}</p>
				<div class="mt-auto pt-4">
					<!-- The enquiry form reads "door" from the address -->
					<a
						href="/{lang}/?door=embed{TOP_LINKS.poc}"
						class={linkClass}
						use:trackClick={{ name: TOP_EVENTS.doorClick, props: { door: 'embed' } }}
					>
						{t.embed.link}
					</a>
				</div>
			</div>
		</div>
	</div>
</section>
