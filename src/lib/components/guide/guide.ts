// Relative imports: the unit tests run without the `$lib` alias.
import { pages, type Page } from '../../pages/registry';
import type { Language } from '../../utils/language';

export type GuideLink = { id: string; label: string; href: string };

/**
 * Link to a page of the registry. Throws when the page is unknown or does not exist in the
 * language, which fails the build because every page is prerendered.
 */
export function pageLink(id: string, lang: Language, list: Page[] = pages): GuideLink {
	const page = list.find((entry) => entry.id === id);
	if (!page?.langs.includes(lang)) throw new Error(`No "${lang}" page with id "${id}"`);
	return { id, label: page.label[lang], href: `/${lang}${page.path}` };
}

/** "2026-01-31" → "2026年1月31日" or "January 31, 2026", whatever the time zone. */
export function formatReviewDate(isoDate: string, lang: Language): string {
	return new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(
		new Date(`${isoDate}T00:00:00Z`)
	);
}
