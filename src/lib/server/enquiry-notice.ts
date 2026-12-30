import {
	DOORS,
	FORM_LANGUAGES,
	FORM_NAME,
	INQUIRY_TYPES,
	SOURCES
} from '../components/enquiry/fields';
// Not through pages/registry.ts: it reads `import.meta.env`, which only exists under Vite, so
// importing it would stop the deployed function from loading. A test compares the two.
import pages from '../pages/pages.json';

const OTHER_PAGE = 'other page';

/** The fields used from Netlify's form submission. `data` also holds personal data. */
export interface FormSubmission {
	id?: string;
	form_name?: string;
	created_at?: string;
	data?: Record<string, unknown> | null;
}

// Anyone can post any value to a public form, so a value is shown only when it is one the site's
// own form can send. A pattern is not enough: a name or a phone number can look like a code.
function known(value: unknown, allowed: readonly string[]): string | undefined {
	if (value === undefined || value === null || value === '') return undefined;
	return typeof value === 'string' && allowed.includes(value) ? value : 'other';
}

// Every post is named after its date, with a number when a day has several. Free text or a longer
// number could be a name or a phone number.
const POST_PATH = /^\/(blog|news)\/20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(-\d{1,2})?\/$/;

// Shows are named freely, so only the names of the existing ones are accepted. The function cannot
// read `src/content/shows/`: a test compares the two and fails when a show is missing here.
export const SHOW_SLUGS = ['ceatec-2026', 'tokyo-international-industry-exhibition-2026'];

/** Path of one of the site's pages, without the query and fragment. */
function pagePath(value: unknown): string | undefined {
	if (value === undefined || value === null || value === '') return undefined;
	if (typeof value !== 'string' || !URL.canParse(value, 'https://site.invalid')) return OTHER_PAGE;
	const { pathname } = new URL(value, 'https://site.invalid');
	const lang = FORM_LANGUAGES.find((code) => `${pathname}/`.startsWith(`/${code}/`));
	if (!lang) return OTHER_PAGE;
	const path = pathname.slice(lang.length + 1);
	// Same rule as pageByPath: the trailing slash is optional
	const withSlash = path.endsWith('/') ? path : `${path}/`;
	const isKnown =
		pages.some((page) => page.path === withSlash) ||
		SHOW_SLUGS.some((slug) => withSlash === `/shows/${slug}/`) ||
		POST_PATH.test(path);
	return isKnown ? pathname : OTHER_PAGE;
}

function submissionTime(value: unknown): string | undefined {
	const date = new Date(typeof value === 'string' ? value : NaN);
	if (Number.isNaN(date.getTime())) return undefined;
	return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
}

/**
 * Text of the chat notice for a form submission. Only the fields named here are read; name,
 * e-mail, company, job title, phone and message must never be added.
 */
export function buildNotice(submission: FormSubmission, inboxUrl?: string): string {
	const data = submission.data ?? {};
	const lines: [string, string | undefined][] = [
		['Form', known(submission.form_name || data['form-name'], [FORM_NAME])],
		['Inquiry type', known(data['inquiry-type'], INQUIRY_TYPES)],
		['Language', known(data.lang, FORM_LANGUAGES)],
		['Door', known(data.sf_door, DOORS)],
		['Page', pagePath(data.sf_page)],
		['Heard about us', known(data['hear-about-us'], SOURCES)],
		['Received', submissionTime(submission.created_at)],
		['Open', inboxUrl || undefined]
	];
	return [
		data.sf_test ? 'TEST New enquiry' : 'New enquiry',
		...lines.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`)
	].join('\n');
}
