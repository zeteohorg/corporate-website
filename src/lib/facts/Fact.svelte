<script lang="ts">
	import { page } from '$app/stores';
	import { fact, factText } from './registry';

	let { id }: { id: string } = $props();

	const lang = $derived($page.params.lang === 'ja' ? 'ja' : 'en');
	const condition = $derived(fact(id).condition?.[lang]);
</script>

<span>{factText(id, lang)}{condition ? ` ${condition}` : ''}</span>
