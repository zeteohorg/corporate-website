<script lang="ts">
	let {
		label,
		hint,
		items
	}: {
		label: string;
		hint?: string;
		items: Array<{ label: string; href: string }>;
	} = $props();

	// <details> keeps the links in the static HTML, opens without scripts, and
	// tells assistive technology whether it is expanded (no aria-expanded needed).
	let open = $state(false);
	let root: HTMLDetailsElement;

	const isOutside = (target: EventTarget | null) =>
		target instanceof Node && !root.contains(target);

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && open) {
			open = false;
			root.querySelector('summary')?.focus();
		}
	}
</script>

<svelte:document
	onclick={(event) => {
		if (isOutside(event.target)) open = false;
	}}
/>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<details
	bind:this={root}
	bind:open
	class="relative"
	onfocusout={(event) => {
		if (isOutside(event.relatedTarget)) open = false;
	}}
	onkeydown={onKeydown}
	onmouseleave={() => (open = false)}
>
	<summary
		class="text-z-text hover:bg-accent focus-visible:outline-z-accent inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-md px-3 text-sm font-medium whitespace-nowrap select-none focus-visible:outline-2 [&::-webkit-details-marker]:hidden"
	>
		{label}
		<svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
			<path
				fill-rule="evenodd"
				d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
				clip-rule="evenodd"
			/>
		</svg>
		{#if hint}
			<span class="text-z-text-caption text-xs">({hint})</span>
		{/if}
	</summary>

	<!-- Padding, not margin: the pointer must not leave the menu on its way down. -->
	<div class="absolute top-full left-0 z-10 pt-1">
		<ul class="bg-z-bg border-z-border min-w-44 rounded-lg border p-1 shadow-lg">
			{#each items as item (item.href)}
				<li>
					<a
						href={item.href}
						class="text-z-text hover:bg-z-bg-sub focus-visible:outline-z-accent flex min-h-11 items-center rounded-md px-3 text-sm font-medium focus-visible:outline-2"
						onclick={() => (open = false)}
					>
						{item.label}
					</a>
				</li>
			{/each}
		</ul>
	</div>
</details>
