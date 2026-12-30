import { buildFeed, postsFromModules } from '$lib/feed';
import { translations } from '$lib/i18n/translations';
import { SITE_ORIGIN } from '$lib/origin';
import type { EntryGenerator, RequestHandler } from './$types';

// Endpoints don't inherit the root layout's options. Nothing links here with a
// relative URL either, so the crawler needs the entries spelled out.
export const prerender = true;
export const entries: EntryGenerator = () => [{ lang: 'en' }, { lang: 'ja' }];

export const GET: RequestHandler = ({ params }) => {
	const lang = params.lang === 'ja' ? 'ja' : 'en';
	const modules = import.meta.glob('/src/content/blog/**/*.{md,mdx}', {
		eager: true,
		query: '?raw',
		import: 'default'
	});

	const xml = buildFeed(
		{
			origin: SITE_ORIGIN,
			lang,
			section: 'blog',
			title: `${translations[lang].blog.title} | Zeteoh`,
			// Same text as the list page's meta description.
			description:
				lang === 'ja'
					? 'Spatial AIと屋内位置測位に関するzeteohのブログ記事一覧。'
					: "zeteoh's blog on Spatial AI, indoor positioning, and manufacturing motion analytics."
		},
		postsFromModules(modules, 'blog', lang)
	);

	return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
