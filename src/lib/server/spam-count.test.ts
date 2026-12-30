import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import onSchedule from '../../../functions/spam-count';
import { buildSpamNotice, checkSpam, type SpamState } from './spam-count';

const store = vi.hoisted(() => ({ get: vi.fn(), setJSON: vi.fn() }));
vi.mock('@netlify/blobs', () => ({ getStore: () => store }));

const PERSONAL = 'hanako@example.com';
const DAY_1 = Date.parse('2026-01-01T00:00:00Z');
const DAY_2 = Date.parse('2026-01-02T00:00:00Z');
const entry = (created_at: string) => ({ created_at, email: PERSONAL, data: { name: PERSONAL } });

let state: SpamState | null;
let pages: unknown[][];
let matrixStatus: number;
let notices: { url: string; text: string }[];

const fetcher = vi.fn(async (input: string, init?: RequestInit) => {
	const url = new URL(input);
	if (url.host === 'matrix.example') {
		notices.push({ url: input, text: JSON.parse(String(init?.body)).body });
		return new Response('{}', { status: matrixStatus });
	}
	expect(new Headers(init?.headers).get('authorization')).toBe('Bearer api-secret');
	if (url.pathname === '/api/v1/sites/site-1/forms') {
		return Response.json([
			{ id: 'other', name: 'newsletter' },
			{ id: 'form-1', name: 'contact-form' }
		]);
	}
	expect(url.pathname).toBe('/api/v1/forms/form-1/submissions');
	expect(url.searchParams.get('state')).toBe('spam');
	const page = Number(url.searchParams.get('page'));
	const link = page < pages.length ? '<https://api.example/?page=2>; rel="next"' : '';
	return Response.json(pages[page - 1], { headers: { Link: link } });
});

const check = (now: number) =>
	checkSpam({
		siteId: 'site-1',
		apiToken: 'api-secret',
		formName: 'contact-form',
		store,
		matrix: { homeserverUrl: 'https://matrix.example', accessToken: 't', roomId: '!r' },
		now,
		fetch: fetcher as unknown as typeof fetch
	});

beforeEach(() => {
	state = null;
	pages = [[]];
	matrixStatus = 200;
	notices = [];
	fetcher.mockClear();
	store.get.mockImplementation(async () => state);
	store.setJSON.mockImplementation(async (_key, value) => void (state = value));
});

describe('checkSpam', () => {
	it('posts one notice for the entries of all pages, without any field of them', async () => {
		pages = [[entry('2025-12-30T01:00:00Z')], [entry('2025-12-31T01:00:00Z')]];
		expect(await check(DAY_1)).toBe(2);
		expect(notices).toHaveLength(1);
		expect(notices[0].text).toBe(buildSpamNotice(2, undefined, 'contact-form'));
		expect(notices[0].text).not.toContain(PERSONAL);
		expect(JSON.stringify(state)).not.toContain(PERSONAL);
	});

	it('is silent until new spam arrives, even if old spam was deleted meanwhile', async () => {
		pages = [[entry('2025-12-30T01:00:00Z'), entry('2025-12-31T01:00:00Z')]];
		await check(DAY_1 - 1);
		expect(await check(DAY_1)).toBe(0);
		expect(notices).toHaveLength(1);

		pages = [[entry('2026-01-01T05:00:00Z')]];
		expect(await check(DAY_2)).toBe(1);
		expect(notices[1].text).toMatch(/^1 new spam entry .*\nSince: 2026-01-01 00:00 UTC\n/);
	});

	it('posts nothing for an empty list', async () => {
		expect(await check(DAY_1)).toBe(0);
		expect(notices).toEqual([]);
		expect(state).toEqual({ checkedAt: DAY_1, newest: 0 });
	});

	it('keeps the state when the notice fails, and retries with the same id', async () => {
		pages = [[entry('2025-12-31T01:00:00Z')]];
		matrixStatus = 500;
		await expect(check(DAY_1)).rejects.toThrow('500');
		expect(state).toBeNull();
		matrixStatus = 200;
		expect(await check(DAY_2)).toBe(1);
		expect(notices[1].url).toBe(notices[0].url);
	});
});

describe('spam-count function', () => {
	const logged: string[] = [];
	const settings = {
		SITE_ID: 'site-1',
		NETLIFY_API_TOKEN: 'api-secret',
		MATRIX_HOMESERVER_URL: 'https://matrix.example',
		MATRIX_ACCESS_TOKEN: 'matrix-secret',
		MATRIX_ROOM_ID: '!r'
	};

	beforeEach(() => {
		logged.length = 0;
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

	it.each(Object.keys(settings))('does nothing and logs one line without %s', async (name) => {
		vi.stubEnv(name, '');
		await onSchedule();
		expect(fetcher).not.toHaveBeenCalled();
		expect(logged).toHaveLength(1);
	});

	it.each([
		[
			'is unreachable',
			() => Promise.reject(new Error(`api-secret ${PERSONAL}`)),
			'the host API request failed (Error)'
		],
		[
			'refuses the token',
			async () => new Response(PERSONAL, { status: 401 }),
			'the host API answered 401'
		],
		[
			'answers with no JSON',
			async () => new Response(PERSONAL),
			'the host API request failed (SyntaxError)'
		],
		[
			'no longer has the form',
			async () => Response.json([{ id: 'x', name: PERSONAL }]),
			'the site has no form named contact-form'
		]
	])('posts the reason, without any content, when the API %s', async (_, answer, reason) => {
		fetcher.mockImplementationOnce(answer);
		await onSchedule();
		expect(logged).toHaveLength(1);
		expect(logged[0]).toMatch(/^Spam count: failed: /);
		expect(logged[0]).not.toMatch(/secret|hanako/);
		expect(notices.map(({ text }) => text)).toEqual([`The spam check failed: ${reason}`]);
	});

	it('does not post the message of an error from elsewhere', async () => {
		store.get.mockRejectedValue(new Error(PERSONAL));
		await onSchedule();
		expect(notices.map(({ text }) => text)).toEqual([
			'The spam check failed: see the function log'
		]);
	});

	it('uses one transaction per day for the failure notice', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		store.get.mockRejectedValue(new Error('down'));
		try {
			for (const time of [DAY_1, DAY_1 + 3_600_000, DAY_2]) {
				vi.setSystemTime(time);
				await onSchedule();
			}
		} finally {
			vi.useRealTimers();
		}
		const [first, retry, nextDay] = notices.map(({ url }) => url);
		expect(first).toMatch(/\/spam-check-failed-2026-01-01$/);
		expect(retry).toBe(first);
		expect(nextDay).toMatch(/\/spam-check-failed-2026-01-02$/);
	});

	it('does not throw when the failure notice fails too', async () => {
		store.get.mockRejectedValue(new Error('down'));
		matrixStatus = 500;
		await onSchedule();
		expect(logged).toEqual([
			'Spam count: failed: down',
			'Spam count: failure notice not sent: Matrix returned 500'
		]);
	});
});
