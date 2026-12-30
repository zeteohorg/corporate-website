import { pageByPath } from '../pages/registry';

export type Language = 'en' | 'ja';

/**
 * Language for a visitor who opens an address without a language prefix: a valid
 * stored choice, else English when the first browser language is English, else
 * Japanese. Only the first language counts, like the host's rules in `_redirects`.
 */
export function chooseLanguage(languages: readonly string[], stored?: string | null): Language {
	if (stored === 'en' || stored === 'ja') return stored;
	return languages[0]?.split('-')[0].toLowerCase() === 'en' ? 'en' : 'ja';
}

/** chooseLanguage() for the current browser; on the server no language is known. */
export function getPreferredLanguage(): Language {
	if (typeof window === 'undefined') return chooseLanguage([]);
	const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
	return chooseLanguage(languages, localStorage.getItem('preferredLanguage'));
}

/** The same page in the other language: /ja/blog/ ↔ /en/blog/ */
export function otherLanguage(lang: string): 'en' | 'ja' {
	return lang === 'ja' ? 'en' : 'ja';
}

/**
 * Language switch target. Posts and shows don't always exist in both languages
 * (their page data carries `alternateLang: null` then), so those fall back to
 * the other language's listing page instead of a 404. Static pages that exist in
 * one language only fall back to the other language's home page.
 */
export function otherLanguagePath(
	pathname: string,
	lang: string,
	alternateLang?: string | null
): string {
	const other = otherLanguage(lang);
	const rest = pathname.replace(/^\/(ja|en)/, '') || '/';
	const post = rest.match(/^\/(blog|news|shows)\/[^/]+/);
	if (post && alternateLang === null) return `/${other}/${post[1]}/`;
	const page = pageByPath(rest);
	if (page && !page.langs.includes(other)) return `/${other}/`;
	return `/${other}${rest}`;
}
