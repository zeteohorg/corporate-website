import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	buildRequests,
	diffPages,
	fingerprint,
	parseSitemap,
	submitChangedPages,
	type Fingerprints
} from './indexnow';

const HOST = 'example.com';
const KEY = 'abcdef0123456789';
const DEPLOY = 'https://deploy-1.example.net';
const A = 'https://example.com/en/';
const B = 'https://example.com/ja/';

const sitemap = (...urls: string[]) =>
	`<urlset>${urls.map((url) => `<url>\n<loc>${url}</loc>\n</url>`).join('')}</urlset>`;
const page = (text: string) => `<title>T</title><main>${text}</main>`;

describe('parseSitemap', () => {
	it('returns unique page addresses on the host, decoded', () => {
		const xml = sitemap(A, A, `${B}?a=1&amp;b=2`, 'https://other.example/', 'not a url');
		expect(parseSitemap(xml, HOST)).toEqual([A, `${B}?a=1&b=2`]);
	});
});

describe('fingerprint', () => {
	const base =
		'<title>T</title><meta name="description" content="D"/><nav>Menu</nav><main><!--a--><p class="x">Hello</p><img src="/a.1.webp"><script>1</script></main>';

	it('ignores markup, scripts, asset names and shared navigation', async () => {
		const rebuilt = base
			.replace('<!--a-->', '<!--b-->')
			.replace('class="x"', 'class="y"')
			.replace('a.1.webp', 'a.2.webp')
			.replace('<script>1', '<script>2')
			.replace('Menu', 'New menu');
		expect(await fingerprint(rebuilt)).toBe(await fingerprint(base));
	});

	it.each([
		['text', 'Hello', 'Bye'],
		['title', '>T<', '>U<'],
		['description', '"D"', '"E"']
	])('changes with the %s', async (_, from, to) => {
		expect(await fingerprint(base.replace(from, to))).not.toBe(await fingerprint(base));
	});
});

describe('diffPages', () => {
	it('returns every page when there is no previous state', () => {
		expect(diffPages([A, B], { [A]: '1' }, null)).toEqual({ changed: [A, B], next: { [A]: '1' } });
	});

	it('returns new and changed pages, and forgets removed ones', () => {
		const previous = { [A]: '1', 'https://example.com/old/': '9' };
		expect(diffPages([A, B], { [A]: '1', [B]: '2' }, previous)).toEqual({
			changed: [B],
			next: { [A]: '1', [B]: '2' }
		});
		expect(diffPages([A], { [A]: '2' }, previous).changed).toEqual([A]);
	});

	it('keeps the previous fingerprint of a page that could not be read', () => {
		expect(diffPages([A, B], {}, { [A]: '1' })).toEqual({ changed: [], next: { [A]: '1' } });
	});
});

describe('buildRequests', () => {
	it('follows the IndexNow format', () => {
		expect(buildRequests([A], HOST, KEY)).toEqual([
			{ host: HOST, key: KEY, keyLocation: `https://example.com/${KEY}.txt`, urlList: [A] }
		]);
	});

	it('sends nothing for no page and at most 10,000 pages per request', () => {
		expect(buildRequests([], HOST, KEY)).toEqual([]);
		const urls = Array.from({ length: 10_001 }, (_, i) => `${A}${i}/`);
		expect(buildRequests(urls, HOST, KEY).map((r) => r.urlList.length)).toEqual([10_000, 1]);
	});
});

describe('submitChangedPages', () => {
	afterEach(() => vi.restoreAllMocks());

	function setup(pages: Record<string, string>, status = 200) {
		let state: Fingerprints | null = null;
		const posts: { urlList: string[] }[] = [];
		const fakeFetch = (async (input: string, init?: RequestInit) => {
			if (init?.method === 'POST') {
				expect(input).toBe('https://api.indexnow.org/indexnow');
				posts.push(JSON.parse(init.body as string));
				return new Response(null, { status });
			}
			const body = pages[input.replace(DEPLOY, '')];
			return new Response(body ?? 'missing', { status: body === undefined ? 404 : 200 });
		}) as typeof fetch;
		const store = {
			get: async () => state,
			setJSON: async (_key: string, value: Fingerprints) => void (state = value)
		};
		const run = () =>
			submitChangedPages({ deployUrl: DEPLOY, host: HOST, key: KEY, store, fetch: fakeFetch });
		return { run, posts, getState: () => state };
	}

	it('submits everything once, then only what changed', async () => {
		const pages = { '/sitemap.xml': sitemap(A, B), '/en/': page('one'), '/ja/': page('two') };
		const { run, posts } = setup(pages);

		expect(await run()).toEqual([A, B]);
		expect(await run()).toEqual([]);
		pages['/ja/'] = page('three');
		expect(await run()).toEqual([B]);
		expect(posts.map((post) => post.urlList)).toEqual([[A, B], [B]]);
	});

	it('does not store the state when IndexNow refuses the request', async () => {
		const { run, getState } = setup({ '/sitemap.xml': sitemap(A), '/en/': page('one') }, 429);
		await expect(run()).rejects.toThrow('429');
		expect(getState()).toBeNull();
	});

	it('carries on when one page cannot be read', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const { run, getState } = setup({ '/sitemap.xml': sitemap(A, B), '/en/': page('one') });
		expect(await run()).toEqual([A, B]);
		expect(Object.keys(getState() ?? {})).toEqual([A]);
	});

	it('fails without posting when the sitemap is missing or lists no page on the host', async () => {
		const missing = setup({});
		await expect(missing.run()).rejects.toThrow('404');
		const foreign = setup({ '/sitemap.xml': sitemap('https://other.example/') });
		await expect(foreign.run()).rejects.toThrow('no page');
		expect([...missing.posts, ...foreign.posts]).toEqual([]);
	});
});
