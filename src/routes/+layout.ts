import type { LayoutLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { browser } from '$app/environment';
import { building } from '$app/environment';
import { getPreferredLanguage } from '$lib/utils/language';

export const prerender = true;
export const trailingSlash = 'always';

export const load: LayoutLoad = ({ url }) => {
	// Don't redirect when building sitemap or prerendering known language routes
	if (url.pathname.startsWith('/sitemap.xml') || (building && url.pathname.match(/^\/(en|ja)/))) {
		return {};
	}

	// Skip redirect if we're already on a language route
	if (url.pathname.match(/^\/(en|ja)/)) {
		return {};
	}

	// "/" is prerendered as a fallback page (production answers it earlier, with
	// the rules in `_redirects`), so the language is only chosen in the browser.
	// Redirect straight to a trailing-slash URL (trailingSlash = 'always' above
	// would otherwise immediately issue a second redirect to add it).
	if (url.pathname === '/') {
		if (!browser) return {};
		throw redirect(307, `/${getPreferredLanguage()}/${url.search}`);
	}

	// Redirect all other routes to preferred language
	// (url.search isn't read here: these routes stay prerendered, and SvelteKit
	// forbids accessing the query string on a prerendered page.)
	const path = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
	throw redirect(307, `/${getPreferredLanguage()}${path}`);
};
