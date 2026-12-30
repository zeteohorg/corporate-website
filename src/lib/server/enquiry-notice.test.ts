import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import onSubmission from '../../../functions/submission-created';
import formSource from '../components/enquiry/EnquiryForm.svelte?raw';
import {
	DOORS,
	FORM_LANGUAGES,
	FORM_NAME,
	INQUIRY_TYPES,
	SOURCES
} from '../components/enquiry/fields';
import { translations } from '../i18n/translations';
import { pageByPath, prerenderEntries } from '../pages/registry';
import { loadShows } from '../shows';
import { buildNotice, SHOW_SLUGS } from './enquiry-notice';

const SHOW_PATHS = FORM_LANGUAGES.flatMap((lang) =>
	loadShows(lang).map(({ slug }) => `/${lang}/shows/${slug}/`)
);
const PERSONAL = {
	name: 'Hanako Example',
	email: 'hanako@example.com',
	company: 'Example Works',
	'job-title': 'Plant Manager',
	phone: '+81-3-0000-0000',
	message: 'Please call me back'
};
const submission = {
	id: 'abc123',
	form_name: 'contact-form',
	created_at: '2026-01-02T03:04:05.678Z',
	// Netlify also repeats some values outside `data`
	...PERSONAL,
	human_fields: { Name: PERSONAL.name, Message: PERSONAL.message },
	data: {
		...PERSONAL,
		ip: '192.0.2.1',
		'inquiry-type': 'astra_poc',
		lang: 'ja',
		sf_door: 'embed',
		sf_page: '/ja/news/',
		'hear-about-us': 'ceatec-2026'
	}
};
const withData = (data: Record<string, unknown>) => ({
	...submission,
	data: { ...submission.data, ...data }
});

function expectNoPersonalData(text: string) {
	for (const value of [...Object.values(PERSONAL), '192.0.2.1']) expect(text).not.toContain(value);
}

describe('buildNotice', () => {
	it('lists the permitted fields and nothing else', () => {
		expect(buildNotice(submission)).toBe(
			[
				'New enquiry',
				'Form: contact-form',
				'Inquiry type: astra_poc',
				'Language: ja',
				'Door: embed',
				'Page: /ja/news/',
				'Heard about us: ceatec-2026',
				'Received: 2026-01-02 03:04 UTC'
			].join('\n')
		);
	});

	it('leaves out missing values', () => {
		expect(buildNotice({})).toBe('New enquiry');
		expect(buildNotice({ data: null, created_at: 'soon' })).toBe('New enquiry');
	});

	it('starts with TEST for a test submission', () => {
		expect(buildNotice(withData({ sf_test: '1' }))).toMatch(/^TEST /);
		expect(buildNotice(withData({ sf_test: '' }))).not.toContain('TEST');
	});

	it('appends the inbox address when there is one', () => {
		expect(buildNotice(submission, 'https://inbox.example/')).toMatch(
			/\nOpen: https:\/\/inbox\.example\/$/
		);
	});

	const FIELDS = {
		'form-name': 'Form: other',
		'inquiry-type': 'Inquiry type: other',
		lang: 'Language: other',
		sf_door: 'Door: other',
		sf_page: 'Page: other page',
		'hear-about-us': 'Heard about us: other'
	};
	const UNKNOWN = [
		...Object.values(PERSONAL),
		'Hanako',
		'Hanako_Example',
		'/090-1234-5678',
		'/en/090-1234-5678/',
		'/hanako@example.com',
		'/ja/blog/hanako@example.com/',
		'/ja/news/hanako/',
		'/ja/news/090-1234-5678/',
		'/ja/news/0901-23-4567/',
		'/ja/news/0312-34-56/',
		'/ja/news/2026-06-09-hanako/',
		'/ja/news/2026-06-09-09012345678/',
		'/ja/shows/hanako/',
		'/ja/shows/hanako-2026/',
		'/ja/shows/090-1234-5678/',
		'/ja/shows/ceatec-2026-hanako/',
		'/ja/shows/ceatec-2026/hanako/',
		'/ja/guides/hanako/',
		'/ja/industries/hanako/'
	];

	it.each(Object.entries(FIELDS))('never shows an unknown value of %s', (field, line) => {
		for (const value of UNKNOWN) {
			const text = buildNotice({ ...withData({ [field]: value }), form_name: undefined });
			expect(text).not.toContain(value);
			expect(text.split('\n')).toContain(line);
		}
	});

	it('does not show an unknown form name given by the host', () => {
		expect(buildNotice({ form_name: 'Hanako' })).toBe('New enquiry\nForm: other');
	});

	it.each([
		['form-name', 'Form', [FORM_NAME]],
		['inquiry-type', 'Inquiry type', INQUIRY_TYPES],
		['lang', 'Language', FORM_LANGUAGES],
		['sf_door', 'Door', DOORS.filter(Boolean)],
		[
			'sf_page',
			'Page',
			[...prerenderEntries(), ...SHOW_PATHS, '/ja/news/2026-06-09/', '/en/blog/2026-06-09-2/']
		],
		['hear-about-us', 'Heard about us', SOURCES]
	])('shows every real value of %s', (field, label, values) => {
		for (const value of values) {
			expect(buildNotice({ data: { [field]: value } })).toBe(`New enquiry\n${label}: ${value}`);
		}
	});

	it.each(['', '/', '/company', '/company/', '/nowhere/', '/company/team/', '/Company/'])(
		'knows the same pages as the registry: "%s"',
		(path) => {
			const shown = pageByPath(path) ? `/en${path}` : 'other page';
			expect(buildNotice({ data: { sf_page: `/en${path}` } })).toBe(`New enquiry\nPage: ${shown}`);
		}
	);

	it.each(['/company/', '/fr/company/', '/en/blog/Hanako/', '/en/blog/a/b/', '/english/'])(
		'does not show the page %s',
		(path) => {
			expect(buildNotice({ data: { sf_page: path } })).toBe('New enquiry\nPage: other page');
		}
	);

	it('shows only the path of the page', () => {
		const url = 'https://site.example/en/?email=hanako@example.com#Hanako';
		expect(buildNotice(withData({ sf_page: url }))).toContain('\nPage: /en/\n');
	});
});

describe('allowed values', () => {
	it('include every published show and no other', () => {
		const published = FORM_LANGUAGES.flatMap((lang) => loadShows(lang).map(({ slug }) => slug));
		expect([...SHOW_SLUGS].sort()).toEqual([...new Set(published)].sort());
	});

	/** Names in the braces of a line of the form's script: `const online = $derived({ a, 'b-c': d })` */
	const namesIn = (line: RegExp) =>
		(formSource.match(line)?.[1] ?? '')
			.split(',')
			.map((part) => part.split(':')[0].trim().replaceAll("'", ''));

	// The tests cannot render a component, so the values are read from what the form is built from
	it.each(FORM_LANGUAGES)('are the ones the form sends (%s)', (lang) => {
		const { common, top } = translations[lang];
		expect(Object.keys(top.poc.form.inquiryOptions)).toEqual([...INQUIRY_TYPES]);

		const renamed = namesIn(/const \{ (.*), \.\.\.others \} = \$derived\(options\)/);
		const others = Object.keys(common.contact.hearAboutUs.options).filter(
			(key) => !renamed.includes(key)
		);
		const pinned = namesIn(/const pinned = \$derived\(\{ (.*) \}\)/);
		const online = namesIn(/const online = \$derived\(\{ (.*) \}\)/);
		// The first option is the empty placeholder
		expect([...pinned, ...online, ...others]).toEqual(['', ...SOURCES]);
		expect(formSource).toContain('{ ...pinned, ...online, ...others }');
	});

	it('include the name of the form', () => {
		expect(formSource).toContain(`name="form-name" value="${FORM_NAME}"`);
	});
});

describe('submission-created function', () => {
	const fetcher = vi.fn<typeof fetch>();
	const logged: unknown[] = [];
	const post = (body: string) =>
		onSubmission(new Request('https://site.example/', { method: 'POST', body }));

	beforeEach(() => {
		logged.length = 0;
		fetcher.mockReset().mockImplementation(async () => new Response('{}'));
		vi.stubGlobal('fetch', fetcher);
		for (const method of ['log', 'error'] as const) {
			vi.spyOn(console, method).mockImplementation((...args) => void logged.push(args.join(' ')));
		}
		vi.stubEnv('MATRIX_HOMESERVER_URL', 'https://matrix.example');
		vi.stubEnv('MATRIX_ACCESS_TOKEN', 'secret-token');
		vi.stubEnv('MATRIX_ROOM_ID', '!room:matrix.example');
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.unstubAllEnvs();
		vi.restoreAllMocks();
	});

	it('uses the same transaction for a repeated submission', async () => {
		await post(JSON.stringify({ payload: submission }));
		await post(JSON.stringify({ payload: submission }));
		const [first, second] = fetcher.mock.calls;
		expect(first[0]).toMatch(/\/enquiry-abc123$/);
		expect(second[0]).toBe(first[0]);
		expectNoPersonalData(String(first[1]?.body));
	});

	it.each(['MATRIX_HOMESERVER_URL', 'MATRIX_ACCESS_TOKEN', 'MATRIX_ROOM_ID'])(
		'does nothing and logs one line without %s',
		async (name) => {
			vi.stubEnv(name, '');
			await post(JSON.stringify({ payload: submission }));
			expect(fetcher).not.toHaveBeenCalled();
			expect(logged).toHaveLength(1);
		}
	);

	it.each([
		['Matrix is unreachable', JSON.stringify({ payload: submission })],
		['the event is not JSON', PERSONAL.name],
		['the event has no submission', 'null']
	])('neither throws nor logs the payload when %s', async (_, body) => {
		fetcher.mockRejectedValue(new Error(PERSONAL.message));
		expect((await post(body)).status).toBe(200);
		expect(logged).toHaveLength(1);
		expectNoPersonalData(logged.join('\n'));
	});
});
