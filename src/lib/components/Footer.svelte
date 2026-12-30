<script lang="ts">
	import { page } from '$app/stores';
	import { translations } from '$lib/i18n/translations';
	import { pageLink } from '$lib/components/guide/guide';
	import { navGroups, type NavGroup } from '$lib/pages/registry';

	const lang = $derived(($page.params.lang ?? 'en') as keyof typeof translations);
	const common = $derived(translations[lang].common);
	const t = $derived(common.footer);
	const address = $derived(translations[lang].top.footer.address);

	// Year at build time; the site is rebuilt on every deploy
	const year = new Date().getFullYear();

	type FooterLink = { href: string; label: string; external?: boolean };
	type FooterColumn = { id: string; title: string; href?: string; links: FooterLink[] };

	const titles: Record<NavGroup['group'], string> = $derived({
		places: common.nav.industries.title,
		guides: lang === 'ja' ? 'ガイド' : 'Guides',
		products: t.product,
		embed: lang === 'ja' ? '開発・販売企業の方へ' : 'For makers',
		resources: t.resources,
		company: t.company,
		legal: t.legal
	});

	const columns: FooterColumn[] = $derived([
		...navGroups(lang).map(({ group, items }) => ({
			id: group,
			title: titles[group],
			// The guides have an index page; the group only exists where that page does.
			href: group === 'guides' ? pageLink('guides', lang).href : undefined,
			links: items
		})),
		{
			id: 'social',
			title: t.social,
			links: [
				{ href: 'https://x.com/zeteoh_ai', label: 'X', external: true },
				{ href: 'https://jp.linkedin.com/company/zeteoh', label: 'LinkedIn', external: true }
			]
		}
	]);
</script>

<footer class="bg-z-dark text-z-on-dark">
	<div class="z-container py-12 lg:py-14">
		<div class="flex flex-col gap-10 lg:flex-row lg:justify-between">
			<div>
				<a
					href="/{lang}/"
					class="inline-block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
				>
					<img
						src="/images/kana-logo-white.png"
						alt="Zeteoh"
						width="100"
						height="28"
						loading="lazy"
						decoding="async"
						class="h-7 w-auto"
					/>
				</a>
				<p class="text-z-on-dark-sub mt-4 text-[13px] leading-[1.6]">{address}</p>
			</div>

			<nav aria-label="Footer">
				<ul
					class="grid grid-cols-2 gap-x-6 gap-y-8 md:flex md:flex-wrap md:justify-between lg:justify-start lg:gap-x-10"
				>
					{#each columns as column (column.id)}
						<li>
							<h2 class="text-[13px] font-bold">
								{#if column.href}
									<a
										href={column.href}
										class="hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
									>
										{column.title}
									</a>
								{:else}
									{column.title}
								{/if}
							</h2>
							<ul class="mt-2">
								{#each column.links as link (link.href)}
									<li>
										<a
											href={link.href}
											target={link.external ? '_blank' : undefined}
											rel={link.external ? 'noopener noreferrer' : undefined}
											class="text-z-on-dark-sub hover:text-z-on-dark inline-flex min-h-11 items-center text-[13px] focus-visible:outline-2 focus-visible:outline-white"
										>
											{link.label}
										</a>
									</li>
								{/each}
							</ul>
						</li>
					{/each}
				</ul>
			</nav>
		</div>

		<p class="text-z-on-dark-caption border-z-dark-border mt-10 border-t pt-6 text-[12px]">
			© {year} Zeteoh, Inc. All rights reserved.
		</p>
	</div>
</footer>
