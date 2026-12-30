/** The fields used from Netlify's form submission. `data` also holds personal data. */
export interface FormSubmission {
	id?: string;
	form_name?: string;
	created_at?: string;
	data?: Record<string, unknown> | null;
}

// Anyone can post any value to a public form, so an accepted field is shown only when it looks
// like one of the site's own codes or paths. Free text, e-mail addresses and phone numbers do not.
const CODE = /^[a-z][a-z0-9_-]{0,39}$/i;
const PATH = /^\/[a-z0-9/_-]{0,119}$/i;

function matching(value: unknown, pattern: RegExp): string | undefined {
	return typeof value === 'string' && pattern.test(value) ? value : undefined;
}

/** Path of a page address, without the query and fragment (they can carry personal data). */
function pagePath(value: unknown): string | undefined {
	if (typeof value !== 'string' || !URL.canParse(value, 'https://site.invalid')) return undefined;
	return matching(new URL(value, 'https://site.invalid').pathname, PATH);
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
	const form = matching(submission.form_name, CODE) ?? matching(data['form-name'], CODE);
	const lines: [string, string | undefined][] = [
		['Form', form],
		['Inquiry type', matching(data['inquiry-type'], CODE)],
		['Language', matching(data.lang, CODE)],
		['Door', matching(data.sf_door, CODE)],
		['Page', pagePath(data.sf_page)],
		['Heard about us', matching(data['hear-about-us'], CODE)],
		['Received', submissionTime(submission.created_at)],
		['Open', inboxUrl || undefined]
	];
	return [
		data.sf_test ? 'TEST New enquiry' : 'New enquiry',
		...lines.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`)
	].join('\n');
}
