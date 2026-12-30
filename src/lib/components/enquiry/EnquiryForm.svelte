<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { translations } from '$lib/i18n/translations';
	import { trackEvent } from '$lib/analytics';
	import { cn } from '$lib/utils';
	import { buildBody, parseDoor, validate, type Door, type FieldErrors } from './fields';

	type Props = { door?: Door; idPrefix?: string; heading?: Snippet };
	let { door = '', idPrefix = 'enquiry', heading }: Props = $props();

	const lang = $derived((page.params.lang ?? 'en') as keyof typeof translations);
	const f = $derived(translations[lang].top.poc.form);
	const contact = $derived(translations[lang].common.contact);
	// The back office reads these field names and option values: do not rename them.
	const TEXT_FIELDS = [
		{ label: 'name', name: 'name', type: 'text', autocomplete: 'name', required: true },
		{ label: 'email', name: 'email', type: 'email', autocomplete: 'email', required: true },
		{ label: 'company', name: 'company', autocomplete: 'organization', required: true },
		{ label: 'jobTitle', name: 'job-title', autocomplete: 'organization-title', required: false }
	] as const;
	const { none, small, medium, large } = $derived(f.headcountOptions);
	const headcounts = $derived({ '': none, '1-20': small, '21-100': medium, '101+': large });
	const { placeholder, options } = $derived(contact.hearAboutUs);
	const { search, socialMedia, aiAssistant, ...others } = $derived(options);
	const pinned = $derived({ '': placeholder, 'ceatec-2026': f.sourceCeatec });
	const online = $derived({ search, 'social-media': socialMedia, 'ai-assistant': aiAssistant });
	const sources = $derived({ ...pinned, ...online, ...others });
	// The query is not available while prerendering. The address wins over the prop.
	const selectedDoor = $derived((browser && parseDoor(page.url.searchParams)) || door);
	let errors = $state<FieldErrors>({});
	let status = $state<'idle' | 'sending' | 'failed'>('idle');

	async function onSubmit(event: SubmitEvent) {
		event.preventDefault();
		const formEl = event.currentTarget as HTMLFormElement;
		const data = new FormData(formEl);
		errors = validate(data);
		if (Object.keys(errors).length) {
			await tick();
			formEl.querySelector<HTMLElement>('[aria-invalid]')?.focus();
			return;
		}
		status = 'sending';
		// Netlify Forms only accepts POSTs to static files. "/" is a server-side
		// redirect (not prerendered), so post to the prerendered top page instead.
		const response = await fetch(`/${lang}/`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body: buildBody(data, page.url.pathname, selectedDoor)
		}).catch(() => null);
		if (!response?.ok) {
			status = 'failed';
			return;
		}
		// Only categorical values go to analytics, never what people typed
		const inquiry_type = String(data.get('inquiry-type') ?? '');
		const hear_about_us = String(data.get('hear-about-us') ?? '');
		trackEvent('Contact Form: Submit', { inquiry_type, hear_about_us, lang, door: selectedDoor });
		await goto(`/${lang}/thanks/`);
	}

	const boxClass =
		'border-z-border-strong bg-z-bg text-z-text focus-visible:outline-z-accent w-full rounded-md border px-3 text-[16px] focus-visible:outline-2 focus-visible:outline-offset-1';
	const inputClass = `${boxClass} h-12 lg:h-11`;
	const checkboxClass = 'border-z-border-strong text-z-accent size-5 rounded';
	const labelClass = 'mb-1.5 block text-[14px] font-bold';
</script>

{#snippet star()}<span class="text-z-accent-text">*</span>{/snippet}
{#snippet select(id: string, name: string, label: string, options: Record<string, string>)}
	<div>
		<label for="{idPrefix}-{id}" class={labelClass}>
			{label}
			{#if id === 'inquiry'}{@render star()}{/if}
		</label>
		<select id="{idPrefix}-{id}" {name} class={inputClass} required={id === 'inquiry'}>
			{#each Object.entries(options) as [value, text] (value)}
				<option {value}>{text}</option>
			{/each}
		</select>
	</div>
{/snippet}

<form
	onsubmit={onSubmit}
	name="contact-form"
	method="POST"
	{...{ 'data-netlify': 'true', 'netlify-honeypot': 'bot-field' }}
	novalidate
	class="border-z-border space-y-5 rounded-xl border p-5 md:p-7"
>
	{@render heading?.()}
	<!-- All fields must be in the static HTML: the host reads their names at deploy time -->
	<input type="hidden" name="form-name" value="contact-form" />
	<input type="hidden" name="lang" value={lang} />
	<input type="hidden" name="sf_page" value={page.url.pathname} />
	<input type="hidden" name="sf_door" value={selectedDoor} />
	<!-- Always empty for visitors; the monthly self-test posts "1" -->
	<input type="hidden" name="sf_test" value="" />
	<label class="hidden"
		>Leave empty <input name="bot-field" tabindex="-1" autocomplete="off" /></label
	>
	{@render select('inquiry', 'inquiry-type', f.inquiryType, f.inquiryOptions)}
	<div class="grid gap-5 md:grid-cols-2 md:gap-x-4">
		{#each TEXT_FIELDS as { label, ...attrs } (label)}
			{@const id = `${idPrefix}-${attrs.name}`}
			{@const error = errors[attrs.name]}
			<div>
				<label for={id} class={labelClass}>
					{f[label]}
					{#if attrs.required}{@render star()}{/if}
				</label>
				<input
					{id}
					type="text"
					{...attrs}
					aria-invalid={error ? 'true' : undefined}
					aria-describedby={error && `${id}-error`}
					class={cn(inputClass, error && 'border-z-accent')}
				/>
				{#if error}
					<p id="{id}-error" class="text-z-accent-text mt-1 text-[13px]">
						{contact.errors[error]}
					</p>
				{/if}
			</div>
		{/each}
	</div>
	<fieldset>
		<legend class={labelClass}>{f.siteType}</legend>
		<div class="grid grid-cols-2 gap-x-4 md:flex md:flex-wrap md:gap-x-5">
			{#each Object.entries(f.siteTypes) as [value, text] (value)}
				<label class="flex min-h-11 cursor-pointer items-center gap-2 text-[15px]">
					<input type="checkbox" name="site-type[]" {value} class={checkboxClass} />
					{text}
				</label>
			{/each}
		</div>
	</fieldset>
	<div class="grid gap-5 md:grid-cols-2 md:gap-4">
		{@render select('headcount', 'headcount', f.headcount, headcounts)}
		{@render select('source', 'hear-about-us', f.source, sources)}
	</div>
	<div>
		<label for="{idPrefix}-message" class={labelClass}>{f.message}</label>
		<textarea id="{idPrefix}-message" name="message" rows="4" class="{boxClass} py-2"></textarea>
	</div>
	<p class="text-z-text-caption text-[13px]">{@render star()} {f.required}</p>
	{#if status === 'failed'}
		<p class="text-z-accent-text text-[14px]" role="alert">{f.sendError}</p>
	{/if}
	<button
		class="z-btn z-btn-primary min-h-[52px] w-full text-[16px] disabled:opacity-60 lg:min-h-12"
		disabled={status === 'sending'}
	>
		{status === 'sending' ? f.sending : f.submit}
	</button>
</form>
