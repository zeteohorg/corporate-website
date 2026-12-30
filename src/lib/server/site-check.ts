/**
 * Compares what the published site answers with what its sitemap promises.
 * Run by `scripts/site-check.mjs`, which Node starts without a build step: no `$lib` import
 * and no syntax that needs compiling here.
 */

const LANGUAGES = ['en', 'ja'];
const FEEDS = LANGUAGES.flatMap((lang) => [`/${lang}/news/rss.xml`, `/${lang}/blog/rss.xml`]);
const CONCURRENCY = 4;
const ATTEMPTS = 2;
/** Keeps the report below the size limit of an issue, even when every page is down. */
const MAX_LISTED = 30;

export interface Answer {
	status: number;
	headers: Record<string, string | string[] | undefined>;
	body: string;
}

/** Requests one address. Must not follow redirects, nor add an Accept-Language header. */
export type Get = (url: string, headers?: Record<string, string>) => Promise<Answer>;

export interface SiteCheckOptions {
	origin: string;
	/** Origin written in the sitemap and the pages; differs from `origin` in a local preview */
	publicOrigin?: string;
	/** The host answers the root address, so a local preview cannot pass this check */
	checkRoot?: boolean;
	get: Get;
	retryDelayMs?: number;
}

type Problem = { url: string; message: string };
type SiteCheckResult = { pages: number; problems: Problem[]; rootChecked: boolean };
type Alternate = { lang: string; href: string };
type Sitemap = Map<string, Alternate[]>;
type PageFacts = ReturnType<typeof parsePage>;

const decode = (text: string) => text.trim().replaceAll('&amp;', '&');

/** Attributes of every tag with the given name. */
function tags(source: string, name: string): Record<string, string>[] {
	const pattern = new RegExp(`<${name}(?=[\\s/>])((?:"[^"]*"|'[^']*'|[^"'>])*)>`, 'gi');
	return Array.from(source.matchAll(pattern), ([, text]) => {
		const attributes = text.matchAll(/([^\s=/"']+)\s*=\s*("[^"]*"|'[^']*'|[^\s"']+)/g);
		return Object.fromEntries(
			Array.from(attributes, ([, key, value]) => [
				key.toLowerCase(),
				decode(value.replace(/^["']|["']$/g, ''))
			])
		);
	});
}

const hasNoindex = (value = '') => /\b(noindex|none)\b/i.test(value);

function toAlternates(links: Record<string, string>[]): Alternate[] {
	return links
		.filter(({ rel, hreflang, href }) => rel === 'alternate' && hreflang && href)
		.map(({ hreflang, href }) => ({ lang: hreflang.toLowerCase(), href }));
}

/** Addresses of a sitemap, each with the language versions listed for it. */
function parseSitemap(xml: string): Sitemap {
	const entries: Sitemap = new Map();
	for (const [, entry] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
		const loc = entry.match(/<loc>([\s\S]*?)<\/loc>/)?.[1];
		if (loc) entries.set(decode(loc), toAlternates(tags(entry, 'xhtml:link')));
	}
	return entries;
}

export function parsePage(source: string, url: string) {
	const html = source.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, '');
	const links = new Set<string>(); // absolute, without fragment
	for (const { href } of tags(html, 'a')) {
		if (href === undefined || !URL.canParse(href, url)) continue;
		links.add(new URL(href, url).href.replace(/#.*$/, ''));
	}
	const headLinks = tags(html, 'link');
	const robots = tags(html, 'meta').filter(({ name }) =>
		/^(robots|googlebot|bingbot)$/i.test(name)
	);
	return {
		lang: tags(html, 'html')[0]?.lang,
		canonicals: headLinks.filter(({ rel }) => rel === 'canonical').map(({ href }) => href),
		noindex: robots.some(({ content }) => hasNoindex(content)),
		alternates: toAlternates(headLinks),
		links
	};
}

const languageOf = (url: string) => {
	const prefix = new URL(url).pathname.split('/')[1];
	return LANGUAGES.includes(prefix) ? prefix : undefined;
};

/** What is wrong with what a page says about itself and its language versions. */
function checkPage(url: string, sitemap: Sitemap, pages: Map<string, PageFacts>): string[] {
	const messages: string[] = [];
	const { lang, canonicals, noindex, alternates } = pages.get(url)!;
	const expected = languageOf(url);
	if (noindex) messages.push('is marked noindex');
	if (canonicals.length !== 1 || canonicals[0] !== url) {
		messages.push(`canonical is ${canonicals.join(', ') || 'missing'}`);
	}
	if (!expected || lang?.toLowerCase().split('-')[0] !== expected) {
		messages.push(`html lang is ${lang || 'missing'}, expected ${expected ?? 'a language prefix'}`);
	}

	const names = (list: Alternate[], other: Alternate) =>
		list.some(({ lang, href }) => lang === other.lang && href === other.href);
	// Without this, hreflang tags removed from both versions at once would go unnoticed.
	// x-default is optional, and posts have it in the sitemap only.
	for (const listed of sitemap.get(url) ?? []) {
		if (listed.lang !== 'x-default' && !names(alternates, listed)) {
			messages.push(`hreflang ${listed.lang} (${listed.href}) is in the sitemap, not on the page`);
		}
	}
	for (const href of new Set(alternates.map((alternate) => alternate.href))) {
		const target = pages.get(href);
		if (!sitemap.has(href)) {
			messages.push(`hreflang points to ${href}, which is not in the sitemap`);
		} else if (target && !names(target.alternates, { lang: expected ?? '', href: url })) {
			messages.push(`hreflang points to ${href}, which does not point back`);
		}
	}
	return messages;
}

/**
 * Reports pages that neither the home page nor a list page of their language links to.
 * Every link in the HTML counts, also in the footer and in a closed menu.
 */
function checkLinks(pages: Map<string, PageFacts>, origin: string) {
	return LANGUAGES.flatMap((lang): Problem[] => {
		const sources = ['', 'news/', 'blog/', 'shows/'].map((path) => `${origin}/${lang}/${path}`);
		// Without one of them, every post or show would be reported as unlinked, which hides the cause
		const missing = sources.filter((source) => !pages.has(source));
		const skipped = `was not read, so links to /${lang}/ pages are not checked`;
		if (missing.length > 0) return missing.map((url) => ({ url, message: skipped }));
		const linked = new Set(sources.flatMap((source) => [...pages.get(source)!.links]));
		// List pages link to posts without the final slash, which the host adds
		return [...pages.keys()]
			.filter(
				(url) => languageOf(url) === lang && !linked.has(url) && !linked.has(url.slice(0, -1))
			)
			.map((url) => ({
				url,
				message: `is not linked from the /${lang}/ home, news, blog or shows page`
			}));
	});
}

const header = (answer: Answer, name: string) => [answer.headers[name] ?? ''].flat().join(', ');
const isRedirect = (status: number) => status >= 300 && status < 400;
const describe = (answer: Answer) =>
	isRedirect(answer.status)
		? `redirects (${answer.status}) to ${header(answer, 'location')}`
		: `answers ${answer.status}`;

export async function checkSite(options: SiteCheckOptions): Promise<SiteCheckResult> {
	const { get, checkRoot = true, retryDelayMs = 2000 } = options;
	const origin = new URL(options.origin).origin;
	const publicOrigin = new URL(options.publicOrigin ?? origin).origin;
	const problems: Problem[] = [];
	const report = (url: string, ...messages: string[]) =>
		problems.push(...messages.map((message) => ({ url, message })));

	/** Reads a public address from the checked origin. Tries again after a temporary error. */
	const request = async (url: string, headers?: Record<string, string>) => {
		const { pathname, search } = new URL(url);
		for (let attempt = 1; ; attempt++) {
			try {
				const answer = await get(origin + pathname + search, headers);
				if (attempt === ATTEMPTS || (answer.status < 500 && answer.status !== 429)) return answer;
			} catch (error) {
				if (attempt === ATTEMPTS) return void report(url, `cannot be read (${error})`);
			}
			await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
		}
	};
	const read = async (url: string) => {
		const answer = await request(url);
		if (answer?.status === 200) return answer;
		if (answer) report(url, describe(answer));
	};

	const sitemapUrl = `${publicOrigin}/sitemap.xml`;
	const sitemapAnswer = await read(sitemapUrl);
	const sitemap = parseSitemap(sitemapAnswer?.body ?? '');
	if (sitemapAnswer && sitemap.size === 0) report(sitemapUrl, 'lists no address');

	const pages = new Map<string, PageFacts>();
	const queue = [...sitemap.keys()].filter((url) => {
		const valid = URL.canParse(url) && new URL(url).origin === publicOrigin;
		if (!valid) report(url, `is in the sitemap but not on ${publicOrigin}`);
		return valid;
	});
	const worker = async () => {
		for (let url = queue.shift(); url !== undefined; url = queue.shift()) {
			const answer = await read(url);
			if (!answer) continue;
			const facts = parsePage(answer.body, url);
			const noindex = facts.noindex || hasNoindex(header(answer, 'x-robots-tag'));
			pages.set(url, { ...facts, noindex });
		}
	};
	await Promise.all(Array.from({ length: CONCURRENCY }, worker));

	// Pages arrive in any order: go through the sitemap so that reports are comparable
	for (const url of sitemap.keys()) {
		if (pages.has(url)) report(url, ...checkPage(url, sitemap, pages));
	}
	if (sitemap.size > 0) problems.push(...checkLinks(pages, publicOrigin));

	for (const path of FEEDS) {
		const answer = await read(publicOrigin + path);
		const type = answer && header(answer, 'content-type');
		if (type !== undefined && !/^(application|text)\/([\w.-]+\+)?xml\b/i.test(type)) {
			report(publicOrigin + path, `content type is ${type || 'missing'}, expected XML`);
		}
	}

	const root = `${publicOrigin}/`;
	for (const language of checkRoot ? ['en', 'ja', undefined] : []) {
		const target = language === 'en' ? '/en/' : '/ja/';
		const answer = await request(root, language ? { 'accept-language': language } : {});
		if (!answer) continue;
		const reached = [target, origin + target].includes(header(answer, 'location'));
		if (reached && isRedirect(answer.status)) continue;
		const sent = language ?? 'not sent';
		report(root, `${describe(answer)}, expected ${target} (Accept-Language ${sent})`);
	}

	return { pages: sitemap.size, problems, rootChecked: checkRoot };
}

export function formatReport({ pages, problems, rootChecked }: SiteCheckResult): string {
	const byUrl = Map.groupBy(problems, ({ url }) => url);
	const lines = [
		'## Site check\n',
		`Addresses in the sitemap: ${pages}. Problems: ${problems.length}.`,
		`Redirect of the root address: ${rootChecked ? 'checked' : 'not checked'}.\n`
	];
	for (const [url, found] of [...byUrl].slice(0, MAX_LISTED)) {
		lines.push(`- ${url}`, ...found.map(({ message }) => `  - ${message}`));
	}
	if (byUrl.size > MAX_LISTED) lines.push(`- … and ${byUrl.size - MAX_LISTED} more addresses`);
	return `${lines.join('\n')}\n`;
}
