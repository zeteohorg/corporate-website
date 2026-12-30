import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import onSchedule from '../../../functions/form-self-test';
import formSource from '../components/enquiry/EnquiryForm.svelte?raw';
import { buildTestBody } from './form-self-test';

const EMAIL = 'form-test@example.com';

describe('buildTestBody', () => {
	const body = new URLSearchParams(buildTestBody(EMAIL));

	it('is marked as a test', () => {
		expect(Object.fromEntries(body)).toMatchObject({
			'form-name': 'contact-form',
			sf_test: '1',
			sf_page: '/en/',
			name: 'Form self-test',
			email: EMAIL
		});
	});

	it.each([...body.keys()])('uses a field the form has: %s', (name) => {
		expect(formSource).toMatch(new RegExp(`name="${name}"|'${name}'`));
	});
});

describe('form-self-test function', () => {
	const fetcher = vi.fn<typeof fetch>();
	const logged: string[] = [];
	const settings = {
		URL: 'https://site.example',
		FORM_TEST_EMAIL: EMAIL,
		MATRIX_HOMESERVER_URL: 'https://matrix.example',
		MATRIX_ACCESS_TOKEN: 'matrix-secret',
		MATRIX_ROOM_ID: '!r'
	};

	beforeEach(() => {
		logged.length = 0;
		fetcher.mockReset().mockImplementation(async () => new Response('{}'));
		vi.stubGlobal('fetch', fetcher);
		for (const method of ['log', 'error'] as const) {
			vi.spyOn(console, method).mockImplementation((...args) => void logged.push(args.join(' ')));
		}
		for (const [name, value] of Object.entries(settings)) vi.stubEnv(name, value);
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.unstubAllEnvs();
		vi.restoreAllMocks();
	});

	it('posts once to the live form and says nothing in the room on success', async () => {
		await onSchedule();
		expect(fetcher).toHaveBeenCalledTimes(1);
		const [url, init] = fetcher.mock.calls[0];
		expect(url).toBe('https://site.example/en/');
		expect(init).toMatchObject({
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body: buildTestBody(EMAIL)
		});
	});

	it.each([
		['an error', async () => new Response(EMAIL, { status: 404 }), 'the host answered 404'],
		['no answer', () => Promise.reject(new TypeError(EMAIL)), 'no answer (TypeError)']
	])('posts a notice on %s', async (_, answer, reason) => {
		fetcher.mockImplementationOnce(answer);
		await onSchedule();
		expect(fetcher).toHaveBeenCalledTimes(2);
		const [url, init] = fetcher.mock.calls[1];
		expect(url).toContain('https://matrix.example/');
		const text = JSON.parse(String(init?.body)).body;
		expect(text).toContain('form is broken');
		expect(text).toContain(reason);
		expect(text + logged.join()).not.toContain(EMAIL);
	});

	it.each(Object.keys(settings))('does nothing and logs one line without %s', async (name) => {
		vi.stubEnv(name, '');
		await onSchedule();
		expect(fetcher).not.toHaveBeenCalled();
		expect(logged).toHaveLength(1);
	});

	it('neither throws nor logs the submission when nothing can be reached', async () => {
		fetcher.mockRejectedValue(new Error(EMAIL));
		await onSchedule();
		expect(logged).toHaveLength(1);
		expect(logged[0]).not.toMatch(/form-test@|secret/);
	});
});
