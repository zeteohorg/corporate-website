import { error } from '@sveltejs/kit';
import { compile } from 'mdsvex';
import remarkGfm from 'remark-gfm';
import { loadShows } from '$lib/shows';
import { otherLanguage } from '$lib/utils/language';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const lang = params.lang === 'ja' ? 'ja' : 'en';
	const show = loadShows(lang).find(({ slug }) => slug === params.slug);
	if (!show) error(404, `Could not find show ${params.slug}`);

	const compiled = await compile(show.body, { remarkPlugins: [remarkGfm] });
	const other = otherLanguage(lang);

	return {
		show,
		html: compiled?.code ?? '',
		builtAt: Date.now(),
		// Also read by the language switch in the header
		alternateLang: loadShows(other).some(({ slug }) => slug === show.slug) ? other : null
	};
};
