<script lang="ts">
	import { page } from '$app/state';
	import GuidePage from '$lib/components/guide/GuidePage.svelte';
	import * as copy from './copy';

	const content = $derived(copy[page.params.lang === 'ja' ? 'ja' : 'en']);
</script>

<GuidePage {content} />
