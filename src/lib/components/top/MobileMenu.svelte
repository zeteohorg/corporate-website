<script lang="ts">
	import { Menu, X } from 'lucide-svelte';
	import { page } from '$app/stores';
	import { translations } from '$lib/i18n/translations';
	import { trackClick } from '$lib/analytics';
	import { TOP_EVENTS, TOP_LINKS, topHref } from '$lib/config/top';
	import { otherLanguage, otherLanguagePath } from '$lib/utils/language';
	import { pageLink } from '$lib/components/guide/guide';
	import { navGroups } from '$lib/pages/registry';
	import { mobileMenuOpen } from '$lib/stores/top';
	import Logo from '../Logo.svelte';

	let { onTopPage = false }: { onTopPage?: boolean } = $props();

	const lang = $derived(($page.params.lang ?? 'en') as keyof typeof translations);
	const t = $derived(translations[lang].top.nav);
	const href = (anchor: string) => topHref(lang, anchor, onTopPage);

	const groups = $derived(navGroups(lang));
	const places = $derived(groups.find(({ group }) => group === 'places')?.items ?? []);
	const products = $derived(groups.find(({ group }) => group === 'products')?.items ?? []);
	// One link to the index page stands for all the guides.
	const otherPages = $derived(
		groups
			.filter(({ group }) => group !== 'places' && group !== 'products')
			.flatMap(({ group, items }) => (group === 'guides' ? [pageLink('guides', lang)] : items))
	);

	// A native modal dialog: while closed its links stay in the HTML, but are
	// neither shown nor reachable by keyboard. While open the browser makes the
	// rest of the page inert, closes on Escape and gives focus back on close.
	let dialog: HTMLDialogElement;
	let open = $state(false);
	let pendingAnchor: string | null = null;

	$effect(() => {
		mobileMenuOpen.set(open);
	});

	function openMenu() {
		dialog.showModal();
		open = true;
	}

	// In-page links: close first, then move once the scroll lock is released.
	function onLinkClick(event: MouseEvent) {
		const target = (event.currentTarget as HTMLAnchorElement).getAttribute('href') ?? '';
		if (target.startsWith('#')) {
			event.preventDefault();
			pendingAnchor = target;
		}
		dialog.close();
	}

	function onClose() {
		open = false;
		if (!pendingAnchor) return;
		const anchor = pendingAnchor;
		pendingAnchor = null;
		document.querySelector(anchor)?.scrollIntoView();
		history.pushState(history.state, '', anchor);
	}

	// The desktop layout hides the menu; an open modal would leave the page inert.
	function onResize() {
		if (open && dialog.getClientRects().length === 0) dialog.close();
	}

	const rowClass =
		'border-z-menu-divider flex items-center justify-between gap-3 border-b text-[16px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-z-accent';
</script>

<svelte:window onresize={onResize} />

<button
	type="button"
	aria-label={t.openMenu}
	aria-haspopup="dialog"
	aria-expanded={open}
	aria-controls="mobile-menu"
	onclick={openMenu}
	class="border-z-border text-z-text focus-visible:outline-z-accent inline-flex size-11 items-center justify-center rounded-md border focus-visible:outline-2 focus-visible:outline-offset-2"
>
	<Menu class="size-5" aria-hidden="true" />
</button>

<!-- "open:flex", not "flex": a plain display class would show the closed dialog. -->
<dialog
	bind:this={dialog}
	id="mobile-menu"
	aria-label={t.menuTitle}
	onclose={onClose}
	class="bg-z-bg text-z-text fixed inset-0 h-full max-h-none w-full max-w-none flex-col overflow-y-auto overscroll-contain open:flex"
>
	<div class="border-z-border flex h-16 shrink-0 items-center justify-between border-b px-4">
		<a href="/{lang}/" onclick={onLinkClick} class="flex items-center">
			<Logo />
		</a>
		<button
			type="button"
			onclick={() => dialog.close()}
			aria-label={t.closeMenu}
			class="border-z-border focus-visible:outline-z-accent inline-flex size-11 items-center justify-center rounded-md border focus-visible:outline-2 focus-visible:outline-offset-2"
		>
			<X class="size-5" aria-hidden="true" />
		</button>
	</div>

	<nav class="flex-1 px-4">
		<p class="text-z-text-caption pt-6 pb-1 text-[12px] font-bold">{t.products}</p>
		<ul>
			{#each products as item (item.id)}
				<li>
					<a href={item.href} onclick={onLinkClick} class="{rowClass} h-14 text-[18px] font-bold">
						{item.label}
					</a>
				</li>
			{:else}
				<!-- No product pages yet: link to the sections of the top page. -->
				<li>
					<a href={href(TOP_LINKS.trails)} onclick={onLinkClick} class="{rowClass} h-14 font-bold">
						<span class="text-[18px]">{t.trails}</span>
						<span class="text-z-text-sub text-[12px] font-normal">{t.trailsNote}</span>
					</a>
				</li>
				<li>
					<a href={href(TOP_LINKS.astra)} onclick={onLinkClick} class="{rowClass} h-14 font-bold">
						<span class="text-[18px]">{t.astra}</span>
						<span class="bg-z-accent rounded-full px-2 py-0.5 text-[11px] text-white">
							{t.astraBadge}
						</span>
					</a>
				</li>
			{/each}
		</ul>
		<p class="text-z-text-caption pt-6 pb-1 text-[12px] font-bold">{t.useCases}</p>
		<ul>
			{#each places as item (item.id)}
				<li>
					<a href={item.href} onclick={onLinkClick} class="{rowClass} h-13">
						{item.label}
					</a>
				</li>
			{/each}
		</ul>
		<ul class="mt-4">
			{#each otherPages as item (item.id)}
				<li>
					<a href={item.href} onclick={onLinkClick} class="{rowClass} h-13">{item.label}</a>
				</li>
			{/each}
		</ul>
	</nav>

	<div
		class="bg-z-bg sticky bottom-0 shrink-0 px-4 pt-4"
		style="padding-bottom: calc(16px + env(safe-area-inset-bottom))"
	>
		<div class="mb-3 flex items-center gap-2 text-[14px]">
			<span class="border-z-text border-b-2 font-bold" aria-current="true">
				{lang === 'ja' ? '日本語' : 'EN'}
			</span>
			<span class="text-z-text-caption" aria-hidden="true">/</span>
			<a
				href={otherLanguagePath($page.url.pathname, lang, $page.data.alternateLang)}
				hreflang={otherLanguage(lang)}
				lang={otherLanguage(lang)}
				class="inline-flex min-h-11 items-center px-1"
				use:trackClick={{ name: TOP_EVENTS.langSwitch, props: { to: otherLanguage(lang) } }}
			>
				{lang === 'ja' ? 'EN' : '日本語'}
			</a>
		</div>
		<a
			href={href(TOP_LINKS.poc)}
			onclick={onLinkClick}
			class="z-btn z-btn-primary w-full text-[16px]"
			use:trackClick={{ name: TOP_EVENTS.ctaClick, props: { location: 'menu' } }}
		>
			{translations[lang].top.hero.primary}
		</a>
	</div>
</dialog>

<style>
	:global(html:has(#mobile-menu[open])) {
		overflow: hidden;
	}
</style>
