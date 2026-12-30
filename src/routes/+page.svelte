<!--
	Fallback only: in production the root rules in `_redirects` answer "/" first.
	Where they don't run (local preview), the root +layout.ts load picks the
	language in the browser; without JavaScript these links remain.
-->
<svelte:head>
	<title>Zeteoh, Inc.</title>
</svelte:head>

<nav
	aria-label="Language / 言語"
	class="z-container flex items-center justify-center gap-8 py-24 text-lg"
>
	<a href="/ja/" hreflang="ja" lang="ja" class="underline">日本語</a>
	<a href="/en/" hreflang="en" lang="en" class="underline">English</a>
</nav>
