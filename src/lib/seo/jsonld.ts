// Relative imports: the unit tests run without the `$lib` alias.
import { SITE_ORIGIN } from '../origin';
import { pageByPath, type Page } from '../pages/registry';
import type { Language } from '../utils/language';

/**
 * Structured data (schema.org) for the static pages, rendered by `JsonLd.svelte`.
 * Blog and news posts build their own Article and BreadcrumbList.
 */

const CONTEXT = 'https://schema.org';

const absoluteUrl = (lang: Language, path: string) => `${SITE_ORIGIN}/${lang}${path}`;

/** Registry page for a path without language prefix, if it exists in the language. */
function findPage(path: string, lang: Language, list?: Page[]): Page | undefined {
	const page = pageByPath(path, list);
	return page?.langs.includes(lang) ? page : undefined;
}

const webSiteNode = (lang: Language) => ({
	'@type': 'WebSite',
	name: 'Zeteoh',
	url: absoluteUrl(lang, '/'),
	inLanguage: lang
});

export function organization() {
	return {
		'@context': CONTEXT,
		'@type': 'Organization',
		name: 'Zeteoh, Inc.',
		alternateName: ['zeteoh', 'zeteoh株式会社'],
		url: SITE_ORIGIN,
		logo: `${SITE_ORIGIN}/images/kana-logo-bl.png`,
		sameAs: ['https://x.com/zeteoh_ai', 'https://jp.linkedin.com/company/zeteoh']
	};
}

/** The site in one language; its address is the home page of that language. */
export function webSite(lang: Language) {
	return { '@context': CONTEXT, ...webSiteNode(lang) };
}

// The helpers below take the page list as an optional last argument, for tests.

/** Undefined for a path that is not in the registry in this language. */
export function webPage(path: string, lang: Language, list?: Page[]) {
	const page = findPage(path, lang, list);
	if (!page) return undefined;
	return {
		'@context': CONTEXT,
		'@type': 'WebPage',
		name: page.label[lang],
		url: absoluteUrl(lang, page.path),
		inLanguage: lang,
		isPartOf: webSiteNode(lang)
	};
}

/** Home, the page one level up if there is one, then the page. Undefined for the home page and for unknown paths. */
export function breadcrumbs(path: string, lang: Language, list?: Page[]) {
	const home = findPage('/', lang, list);
	const page = findPage(path, lang, list);
	if (!home || !page || page === home) return undefined;
	const parent = findPage(page.path.replace(/[^/]+\/$/, ''), lang, list) ?? home;
	return {
		'@context': CONTEXT,
		'@type': 'BreadcrumbList',
		itemListElement: [...new Set([home, parent, page])].map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.label[lang],
			item: absoluteUrl(lang, item.path)
		}))
	};
}
