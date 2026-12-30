import { beforeEach, expect, it, vi } from 'vitest';
import onSchedule from '../../../../functions/monthly-digest';
import { runDigest } from './digest';

const rsa = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048 };
const usages: KeyUsage[] = ['sign', 'verify'];
const options = { ...rsa, publicExponent: new Uint8Array([1, 0, 1]) };
const { privateKey, publicKey } = await crypto.subtle.generateKey(options, true, usages);
const der = new Uint8Array(await crypto.subtle.exportKey('pkcs8', privateKey));
const pem = `-----BEGIN PRIVATE KEY-----\n${btoa(String.fromCharCode(...der))}\n-----END PRIVATE KEY-----\n`;
const env = {
	MATRIX_HOMESERVER_URL: 'https://matrix.example',
	MATRIX_ACCESS_TOKEN: 'secret',
	MATRIX_ROOM_ID: '!r',
	GSC_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: 'secret', private_key: pem }),
	GSC_SITE_URL: 'sc-domain:example.com',
	PLAUSIBLE_BASE_URL: 'https://stats.example/',
	PLAUSIBLE_API_KEY: 'secret',
	PLAUSIBLE_SITE_ID: 'example.com',
	DIGEST_BRAND_TERMS: 'acme, '
};

const row = (key: string, clicks: number, impressions: number, position: number) => {
	return { keys: [key], clicks, impressions, position };
};
let search: Record<string, object[]>;
let answers: Record<string, () => Response>;
let notices: string[], logged: string[];
let assertion = '';
let goalStatus: number;

const fetcher = (async (input: string, { body }: { body: string | URLSearchParams }) => {
	const { host, pathname } = new URL(input);
	if (answers[host]) return answers[host]();
	if (body instanceof URLSearchParams) {
		assertion = body.get('assertion') ?? '';
		return Response.json({ access_token: 'token' });
	}
	const sent = JSON.parse(body);
	if (host === 'matrix.example') notices.push(sent.body);
	if (host === 'stats.example') {
		const [before, goal] = [sent.date_range[1] === '2025-11-30', sent.filters.length > 0];
		const metrics = [goal ? (before ? 4 : 2) : 80];
		const status = goal ? goalStatus : 200;
		return Response.json({ results: [{ metrics, dimensions: sent.dimensions }] }, { status });
	}
	if (pathname.includes('/sc-domain%3Aexample.com/')) {
		return Response.json({ rows: search[sent.dimensions[0] ?? sent.startDate] });
	}
	return Response.json({});
}) as unknown as typeof fetch;
const run = (settings = {}) =>
	runDigest({ ...env, ...settings }, Date.parse('2026-01-05T00:00:00Z'), fetcher);

beforeEach(() => {
	[answers, notices, logged, goalStatus] = [{}, [], [], 200];
	search = {
		'2025-12-01': [row('', 12, 300, 5)],
		'2025-11-01': [row('', 10, 400, 5)],
		query: [row('uwb', 2, 9, 4), row('ＡＣＭＥ co', 7, 20, 1), row('me@example.com', 6, 9, 1)],
		page: [
			row('https://example.com/a', 9, 90, 3),
			row('https://example.com/a#x', 0, 99, 2),
			row('https://example.com/b', 0, 50, 14.26),
			row('https://example.com/c', 0, 40, 5)
		]
	};
	for (const method of ['log', 'error'] as const) {
		vi.spyOn(console, method).mockImplementation((text) => void logged.push(text));
	}
});

it('posts one digest of the last full month, with fixed suggestions', async () => {
	await run();
	expect(notices).toEqual([
		`Website digest for 2025-12, compared with 2025-11

Google search: clicks 12 (before: 10, +20%), impressions 300 (before: 400, -25%)
Top queries without brand terms: uwb (2 clicks, 9 shown)
Top pages: example.com/a (9 clicks, 90 shown); example.com/b (0 clicks, 50 shown); example.com/c (0 clicks, 40 shown)
Pages with an average position worse than 10: example.com/b (14.3, 50 shown)
Pages shown but never clicked: example.com/b (0 clicks, 50 shown); example.com/c (0 clicks, 40 shown)

Visitors: 80 (before: 80, +0%)
Top entry pages: visit:entry_page (80)
Top sources: visit:source (80)
Form submissions: 2 (before: 4, -50%), by source: visit:source (2)

Suggestions (pick at most two):
1. Improve the content of example.com/b (position worse than 10)
2. Rewrite title and description of example.com/c
3. Check the way from the top entry page visit:entry_page to the form (submissions: 2, before: 4)`
	]);
	expect(logged[0]).toMatch(/Bing search skipped, not set: BING_WEBMASTER_API_KEY$/);

	// The token request is signed with the service account key
	const [head, claims, signature] = assertion.split('.');
	const decode = (part: string) => atob(part.replaceAll('-', '+').replaceAll('_', '/'));
	const bytes = Uint8Array.from(decode(signature), (char) => char.charCodeAt(0));
	const signed = new TextEncoder().encode(`${head}.${claims}`);
	expect(await crypto.subtle.verify(rsa.name, publicKey, bytes, signed)).toBe(true);
	expect(JSON.parse(decode(claims))).toMatchObject({ iss: 'secret', iat: 1767571200 });
});

it('lists dated posts, but no query with a phone number', async () => {
	search.page = [row('https://example.com/ja/news/2026-06-09/', 0, 50, 14)];
	search.query = [row('acme 090-1234-5678', 5, 9, 1), row('call 090-1234-5678', 5, 9, 1)];
	await run();
	const post = 'example.com/ja/news/2026-06-09/';
	expect(notices[0]).toContain(`\nTop pages: ${post} (0 clicks, 50 shown)\n`);
	expect(notices[0]).toContain(`worse than 10: ${post} (14.0, 50 shown)\n`);
	expect(notices[0]).toContain(`never clicked: ${post} (0 clicks, 50 shown)\n`);
	expect(notices[0]).toContain(`\n1. Improve the content of ${post} `);
	expect(notices[0]).toContain('\nTop queries without brand terms: none\n');
	expect(notices[0]).not.toContain('1234');
});

it('stays within 25 lines, whatever the values hold', async () => {
	search.page = Array(99).fill(row('long\n'.repeat(50), 0, 50, 5));
	await run({ BING_WEBMASTER_API_KEY: 'secret' });
	expect(notices[0].split('\n').length).toBeLessThanOrEqual(25);
	expect(notices[0]).toContain('\nBing search: unavailable (not built yet)\n');
});

it('says so when only the goal is missing', async () => {
	goalStatus = 400;
	await run();
	expect(notices[0]).toContain('\nForm submissions: unavailable (is the goal set up?)\n');
	expect(notices[0]).toContain('\nVisitors: 80 ');
});

it('names failed sources, quotes no secret and never throws', async () => {
	answers['www.googleapis.com'] = () => new Response('secret', { status: 403 });
	answers['stats.example'] = () => new Response('secret');
	await run();
	expect(notices[0]).toContain('\nGoogle search: unavailable (answered 403)\n');
	expect(notices[0]).toContain('\nVisits: unavailable (request failed, SyntaxError)\n');
	await run({ GSC_SERVICE_ACCOUNT_JSON: 'secret' });
	expect(notices[1]).toContain('unavailable (the service account key cannot be used)');
	answers['matrix.example'] = () => new Response('secret', { status: 500 });
	await run();
	expect(logged.at(-1)).toBe('Monthly digest: not posted: Matrix returned 500');
	expect([...notices, ...logged].join()).not.toContain('secret');
});

it('posts nothing without a room or without any source', async () => {
	await run({ GSC_SITE_URL: '', PLAUSIBLE_API_KEY: '' });
	expect(logged).toHaveLength(3);
	await onSchedule();
	expect(logged.at(-1)).toBe('Monthly digest: not configured, nothing sent');
	expect(notices).toEqual([]);
});
