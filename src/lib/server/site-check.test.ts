import { describe, expect, it } from 'vitest';
import { checkSite, formatReport, parsePage, type Answer, type Get } from './site-check';

const ORIGIN = 'https://site.example';
const SHOW = '/shows/a/'; // linked from the show list only
const GUIDE = '/guides/a/'; // linked from the footer of the home page only
const PLACE = '/industries/a/'; // linked from the closed mobile menu of the home page only
const LINKED = ['/', '/news/', '/blog/', '/shows/', '/news/a/'];
const PATHS = [...LINKED, SHOW, GUIDE, PLACE];
const POST = '/en/news/a/';

const alternates = (path: string, tag: string) =>
	['en', 'ja']
		.map((l) => `<${tag} rel="alternate" hreflang="${l}" href="${ORIGIN}/${l}${path}" />`)
		.join('');
const anchors = (lang: string, paths: string[]) =>
	paths.map((p) => `<a class="x > y" href="/${lang}${p}">x</a>`).join('');
const body = (lang: string, path: string) => {
	const menu = path === '/' ? anchors(lang, [PLACE]) : '';
	const footer = path === '/' ? anchors(lang, [GUIDE]) : '';
	return (
		`<header><dialog><nav>${menu}</nav></dialog></header>` +
		`<main>${anchors(lang, path === '/shows/' ? [...LINKED, SHOW] : LINKED)}</main>` +
		`<footer>${footer}</footer>`
	);
};
const html = (lang: string, path: string) =>
	`<!doctype html><html lang="${lang}"><head>` +
	`<link rel="canonical" href="${ORIGIN}/${lang}${path}" />${alternates(path, 'link')}</head>` +
	`<body>${body(lang, path)}</body></html>`;

const answer = (body: string, headers = {}, status = 200): Answer => ({ status, headers, body });
const redirect = (location: string) => answer('', { location }, 302);
const missing = answer('', {}, 404);

type Changes = Record<string, Answer | ((old: Answer) => Answer)>;

/** A site without problems, except for the changes. */
function site(changes: Changes = {}): Get {
	const answers: Record<string, Answer> = {};
	let sitemap = '';
	for (const lang of ['en', 'ja']) {
		for (const path of PATHS) {
			answers[`/${lang}${path}`] = answer(html(lang, path));
			sitemap += `<url><loc>${ORIGIN}/${lang}${path}</loc>${alternates(path, 'xhtml:link')}</url>`;
		}
		const feed = answer('', { 'content-type': 'application/rss+xml' });
		answers[`/${lang}/news/rss.xml`] = answers[`/${lang}/blog/rss.xml`] = feed;
	}
	answers['/sitemap.xml'] = answer(`<urlset>${sitemap}</urlset>`);
	for (const [path, change] of Object.entries(changes)) {
		answers[path] = typeof change === 'function' ? change(answers[path]) : change;
	}
	return async (url, headers = {}) => {
		const root = redirect(headers['accept-language'] === 'en' ? '/en/' : '/ja/');
		const path = new URL(url).pathname;
		return answers[path] ?? (path === '/' ? root : missing);
	};
}

const replace = (from: string | RegExp, to: string) => (old: Answer) =>
	answer(old.body.replace(from, to));

async function problems(changes: Changes, get = site(changes)) {
	const result = await checkSite({ origin: ORIGIN, get, retryDelayMs: 0 });
	return result.problems.map(({ url, message }) => `${url.slice(ORIGIN.length)} ${message}`);
}

describe('checkSite', () => {
	it('finds nothing wrong with a correct site', async () => {
		expect(await problems({})).toEqual([]);
	});

	const robots = '<meta content="noindex, follow" name="robots"></head>';
	const notXml = answer('', { 'content-type': 'text/html' });
	it.each<[string, Changes[string], string]>([
		[POST, missing, 'answers 404'],
		[POST, redirect('/en/'), 'redirects (302) to /en/'],
		[POST, replace('</head>', robots), 'is marked noindex'],
		[POST, (old) => ({ ...old, headers: { 'x-robots-tag': 'noindex' } }), 'is marked noindex'],
		[POST, replace(/(canonical" href=")[^"]*/, '$1/en/'), 'canonical is /en/'],
		[POST, replace('canonical', 'x'), 'canonical is missing'],
		[POST, replace('lang="en"', 'lang="ja"'), 'html lang is ja, expected en'],
		['/en/blog/rss.xml', notXml, 'content type is text/html, expected XML'],
		['/sitemap.xml', answer('<html></html>'), 'lists no address']
	])('%s: %3$s', async (path, change, message) => {
		expect(await problems({ [path]: change })).toEqual([`${path} ${message}`]);
	});

	it('reports hreflang that is missing on one side or on both', async () => {
		const drop = replace(/<link rel="alternate"[^>]*>/g, '');
		expect(await problems({ '/ja/news/a/': drop })).toEqual([
			`${POST} hreflang points to ${ORIGIN}/ja/news/a/, which does not point back`,
			`/ja/news/a/ hreflang en (${ORIGIN}${POST}) is in the sitemap, not on the page`,
			`/ja/news/a/ hreflang ja (${ORIGIN}/ja/news/a/) is in the sitemap, not on the page`
		]);
		expect(await problems({ [POST]: drop, '/ja/news/a/': drop })).toHaveLength(4);
	});

	it('reports a page without a link in its language; one link is enough', async () => {
		const unlink = replace(`href="${POST}"`, 'href="/ja/news/a/"');
		const noSlash = replace(`href="${POST}"`, 'href="/en/news/a"');
		const others = { '/en/': unlink, '/en/blog/': unlink, '/en/shows/': unlink };
		expect(await problems({ ...others, '/en/news/': unlink })).toEqual([
			`${POST} is not linked from the /en/ home, news, blog or shows page`
		]);
		expect(await problems({ ...others, '/en/news/': noSlash })).toEqual([]);
	});

	it.each([
		['show page', '/en/shows/', SHOW],
		['page in the footer', '/en/', GUIDE],
		['page in the mobile menu', '/en/', PLACE]
	])('reports a %s once %s no longer links to it', async (_, source, path) => {
		expect(await problems({ [source]: replace(`href="/en${path}"`, '') })).toEqual([
			`/en${path} is not linked from the /en/ home, news, blog or shows page`
		]);
	});

	it('does not call every page unlinked when a list page is down', async () => {
		expect(await problems({ '/en/news/': missing })).toEqual([
			'/en/news/ answers 404',
			'/en/news/ was not read, so links to /en/ pages are not checked'
		]);
	});

	it('reports a root address that ignores the language', async () => {
		expect(await problems({ '/': redirect(`${ORIGIN}/ja/`) })).toEqual([
			`/ redirects (302) to ${ORIGIN}/ja/, expected /en/ (Accept-Language en)`
		]);
		expect(await problems({ '/': answer('') })).toHaveLength(3);
	});

	it('sends requests to a preview and skips the root there', async () => {
		const requests: string[] = [];
		const get: Get = (url) => site()(requests[requests.push(url) - 1]);
		const origin = 'http://localhost:4317';
		const result = await checkSite({ origin, publicOrigin: ORIGIN, checkRoot: false, get });
		expect(result).toEqual({ pages: 2 * PATHS.length, problems: [], rootChecked: false });
		expect(requests.every((url) => url.startsWith(origin) && url !== `${origin}/`)).toBe(true);
	});

	it('tries again once, then reports', async () => {
		const failures = [new Error('reset'), answer('', {}, 503)];
		const flaky: Get = async (url, headers) => {
			const failure = /\/(en|ja)\/news\/a\/$/.test(url) && failures.shift();
			if (failure instanceof Error) throw failure;
			return failure || site()(url, headers);
		};
		expect(await problems({}, flaky)).toEqual([]);
		const down = await problems({}, () => Promise.reject(new Error('refused')));
		expect(down).toHaveLength(8); // sitemap, 4 feeds, 3 root requests
		expect(down[0]).toBe('/sitemap.xml cannot be read (Error: refused)');
	});
});

it('ignores tags in comments and scripts', () => {
	const hidden = '<!-- <meta name="robots" content="noindex"> --><script>"<a href=/x/>"</script>';
	const facts = parsePage(`${hidden}<a href="/y/?a=1&amp;b=2#z">`, `${ORIGIN}/en/`);
	expect(facts.noindex).toBe(false);
	expect([...facts.links]).toEqual([`${ORIGIN}/y/?a=1&b=2`]);
});

it('shortens a long report', () => {
	const found = Array.from({ length: 31 }, (_, i) => ({ url: `/${i}`, message: 'answers 404' }));
	const report = formatReport({ pages: 40, problems: found, rootChecked: true });
	expect(report).toContain('- /29\n  - answers 404\n- … and 1 more addresses\n');
});
