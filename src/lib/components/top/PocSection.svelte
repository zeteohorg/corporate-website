<script lang="ts">
	import { page } from '$app/stores';
	import { translations } from '$lib/i18n/translations';
	import EnquiryForm from '$lib/components/enquiry/EnquiryForm.svelte';

	const lang = $derived(($page.params.lang ?? 'en') as keyof typeof translations);
	const t = $derived(translations[lang].top.poc);
</script>

{#snippet targetsBlock()}
	<ul class="text-z-text-sub space-y-2 text-[14px] leading-[1.6] lg:text-[15px]">
		{#each t.targets as target (target)}
			<li class="flex gap-2"><span aria-hidden="true">・</span><span>{target}</span></li>
		{/each}
	</ul>
{/snippet}

{#snippet flowBlock()}
	<ol class="flex flex-wrap gap-2">
		{#each t.flow as step, i (step)}
			<li class="bg-z-bg-sub rounded-md px-3 py-2 text-[13px]">
				<span class="font-z-mono">{i + 1}</span>
				{step}
			</li>
		{/each}
	</ol>
{/snippet}

<section id="poc" aria-labelledby="poc-heading" class="bg-z-bg text-z-text z-section">
	<div class="z-container grid gap-8 lg:grid-cols-2 lg:gap-12">
		<div>
			<p class="z-eyebrow text-z-accent-text">{t.eyebrow}</p>
			<h2 id="poc-heading" tabindex="-1" class="z-h2 mt-2 outline-none">{t.title}</h2>
			<p class="z-lead text-z-text-sub mt-3 lg:mt-4">{t.lead}</p>

			<!-- PC: always open -->
			<div class="hidden lg:block">
				<h3 class="mt-8 text-[17px] font-bold">{t.targetsTitle}</h3>
				<div class="mt-3">{@render targetsBlock()}</div>
				<h3 class="mt-8 text-[17px] font-bold">{t.flowTitle}</h3>
				<div class="mt-3">{@render flowBlock()}</div>
			</div>

			<!-- Phone/tablet: collapsed by default -->
			<div class="border-z-border mt-6 divide-y border-y lg:hidden">
				<details class="group">
					<summary
						class="flex min-h-12 cursor-pointer list-none items-center justify-between text-[15px] font-bold"
					>
						{t.targetsTitle}
						<span aria-hidden="true" class="transition-transform group-open:rotate-180">⌄</span>
					</summary>
					<div class="pb-4">{@render targetsBlock()}</div>
				</details>
				<details class="group">
					<summary
						class="flex min-h-12 cursor-pointer list-none items-center justify-between text-[15px] font-bold"
					>
						{t.flowTitle}
						<span aria-hidden="true" class="transition-transform group-open:rotate-180">⌄</span>
					</summary>
					<div class="pb-4">{@render flowBlock()}</div>
				</details>
			</div>
		</div>

		<EnquiryForm idPrefix="poc" />
	</div>
</section>
