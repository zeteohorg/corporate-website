import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import onSubmission from '../../../functions/submission-created';
import { buildNotice } from './enquiry-notice';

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
		sf_door: 'top-hero',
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
				'Door: top-hero',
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

	it.each(Object.entries(PERSONAL))('drops a %s typed into a permitted field', (_, value) => {
		const fields = ['inquiry-type', 'lang', 'sf_door', 'sf_page', 'hear-about-us', 'form-name'];
		const data = Object.fromEntries(fields.map((field) => [field, value]));
		const text = buildNotice({ ...withData(data), form_name: value });
		expectNoPersonalData(text);
		expect(text).toBe('New enquiry\nReceived: 2026-01-02 03:04 UTC');
	});

	it('shows only the path of the page', () => {
		const url = 'https://site.example/en/?email=hanako@example.com#Hanako';
		expect(buildNotice(withData({ sf_page: url }))).toContain('\nPage: /en/\n');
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
