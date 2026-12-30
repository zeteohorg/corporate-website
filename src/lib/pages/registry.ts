import { z } from 'zod';
import type { Language } from '$lib/utils/language';
import pagesJson from './pages.json';

/**
 * The static pages of the site. `pages.json` is the single list: the prerender
 * entries (`svelte.config.js`), the hreflang tags and the sitemap all read it.
 * Blog and news posts are not listed; they come from `src/content/`.
 */

const LANGUAGES = ['en', 'ja'] as const satisfies readonly Language[];

/** Menu groups, in display order. */
const NAV_GROUPS = [
	'places',
	'guides',
	'products',
	'embed',
	'resources',
	'company',
	'legal'
] as const;

const isUnique = (values: readonly string[]) => new Set(values).size === values.length;

// Built inside a function so that the browser bundle can drop it, and zod with it.
const pagesSchema = () =>
	z
		.array(
			z.strictObject({
				id: z.string().min(1),
				/** Without language prefix, with trailing slash; "/" for home */
				path: z.string().regex(/^\/([a-z0-9-]+\/)*$/),
				/** Languages the page exists in */
				langs: z.array(z.enum(LANGUAGES)).min(1).refine(isUnique, 'Duplicate language'),
				/** Short name used in menus */
				label: z.strictObject({ en: z.string().min(1), ja: z.string().min(1) }),
				nav: z.strictObject({ group: z.enum(NAV_GROUPS), order: z.number() }).optional(),
				/** Listed in the sitemap unless false */
				sitemap: z.boolean().optional()
			})
		)
		.refine((list) => isUnique(list.map((page) => page.id)), 'Duplicate id')
		.refine((list) => isUnique(list.map((page) => page.path)), 'Duplicate path');

export type Page = z.infer<ReturnType<typeof pagesSchema>>[number];
export type NavGroup = {
	group: (typeof NAV_GROUPS)[number];
	items: Array<{ id: string; label: string; href: string }>;
};
export type Alternate = { hreflang: Language | 'x-default'; path: string };

/** Throws when the data does not match the schema. */
export const parsePages = (data: unknown): Page[] => pagesSchema().parse(data);

// Validated in the build, the dev server and the tests; the browser gets the
// same data, so it does not check it again.
export const pages: Page[] = import.meta.env.SSR ? parsePages(pagesJson) : (pagesJson as Page[]);

// The helpers take the list as an optional last argument, for tests.

const localizedPath = (lang: Language, page: Page) => `/${lang}${page.path}`;

/** Pages that exist in a language. */
export function pagesFor(lang: Language, list = pages): Page[] {
	return list.filter((page) => page.langs.includes(lang));
}

/** Page for a path without language prefix; the trailing slash is optional. */
export function pageByPath(path: string, list = pages): Page | undefined {
	const withSlash = path.endsWith('/') ? path : `${path}/`;
	return list.find((page) => page.path === withSlash);
}

/**
 * hreflang targets of a page (path without language prefix): each language it
 * exists in, then x-default, which is English when there is an English version.
 * Empty for a path that is not in the registry.
 */
export function alternatesFor(path: string, list = pages): Alternate[] {
	const page = pageByPath(path, list);
	if (!page) return [];
	const langs = LANGUAGES.filter((lang) => page.langs.includes(lang));
	return [
		...langs.map((lang) => ({ hreflang: lang, path: localizedPath(lang, page) })),
		{ hreflang: 'x-default', path: localizedPath(langs[0], page) }
	];
}

/** Menu groups with at least one page in the language, ready to render. */
export function navGroups(lang: Language, list = pages): NavGroup[] {
	return NAV_GROUPS.map((group) => ({
		group,
		items: pagesFor(lang, list)
			.filter((page) => page.nav?.group === group)
			.sort((a, b) => (a.nav?.order ?? 0) - (b.nav?.order ?? 0))
			.map((page) => ({ id: page.id, label: page.label[lang], href: localizedPath(lang, page) }))
	})).filter(({ items }) => items.length > 0);
}

/**
 * Every address to prerender. `svelte.config.js` cannot import TypeScript and
 * builds the same list from the JSON; a test keeps the two equal.
 */
export function prerenderEntries(list = pages): string[] {
	return LANGUAGES.flatMap((lang) => pagesFor(lang, list).map((page) => localizedPath(lang, page)));
}
