// IndexNow protocol: https://www.indexnow.org/documentation
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_URLS_PER_REQUEST = 10_000;
const CONCURRENT_FETCHES = 10;
const FETCH_TIMEOUT_MS = 5_000;
const STATE_KEY = 'fingerprints';

/** Page address -> fingerprint of its content when it was last submitted. */
export type Fingerprints = Record<string, string>;

/** The two methods used from a Netlify Blobs store. */
export interface StateStore {
	get(key: string, options: { type: 'json' }): Promise<Fingerprints | null>;
	setJSON(key: string, value: Fingerprints): Promise<unknown>;
}

export interface SubmitOptions {
	/** Address of the deploy to read pages from. */
	deployUrl: string;
	/** Public host the submitted addresses belong to. */
	host: string;
	/** IndexNow key; the site must serve it at `/<key>.txt`. */
	key: string;
	store: StateStore;
	fetch?: typeof fetch;
}

/** Unique page addresses listed in a sitemap, limited to the given host. */
export function parseSitemap(xml: string, host: string): string[] {
	const urls = Array.from(xml.matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g), ([, loc]) =>
		loc.replaceAll('&amp;', '&')
	);
	return [...new Set(urls)].filter((url) => URL.canParse(url) && new URL(url).host === host);
}

/**
 * Hash of what a reader sees: title, description and the text inside <main>. Markup, scripts,
 * asset file names and the shared header and footer are left out, because they can change on
 * every page at once without any page having new content.
 */
export async function fingerprint(html: string): Promise<string> {
	const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
	const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
	const main = html.match(/<main[\s>][\s\S]*<\/main>/)?.[0] ?? html;
	const text = main
		.replace(/<(script|style)[\s>][\s\S]*?<\/\1>/g, ' ')
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<[^>]*>/g, ' ');
	const content = [title, description, text].map((part) => part.replace(/\s+/g, ' ').trim());
	const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content.join('\n')));
	return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Pages to submit, and the state to store once they are accepted. A page missing from `current`
 * could not be read: it keeps its previous fingerprint, so the next deploy compares it again.
 */
export function diffPages(urls: string[], current: Fingerprints, previous: Fingerprints | null) {
	const next: Fingerprints = {};
	for (const url of urls) {
		const value = current[url] ?? previous?.[url];
		if (value) next[url] = value;
	}
	const changed = previous ? urls.filter((url) => next[url] !== previous[url]) : urls;
	return { changed, next };
}

/** IndexNow request bodies, split at the protocol's limit of addresses per request. */
export function buildRequests(urls: string[], host: string, key: string) {
	const requests = [];
	for (let i = 0; i < urls.length; i += MAX_URLS_PER_REQUEST) {
		requests.push({
			host,
			key,
			keyLocation: `https://${host}/${key}.txt`,
			urlList: urls.slice(i, i + MAX_URLS_PER_REQUEST)
		});
	}
	return requests;
}

async function fetchText(url: string, fetcher: typeof fetch): Promise<string> {
	const response = await fetcher(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
	if (!response.ok) throw new Error(`GET ${url} returned ${response.status}`);
	return response.text();
}

async function fingerprintPages(urls: string[], deployUrl: string, fetcher: typeof fetch) {
	const result: Fingerprints = {};
	for (let i = 0; i < urls.length; i += CONCURRENT_FETCHES) {
		await Promise.all(
			urls.slice(i, i + CONCURRENT_FETCHES).map(async (url) => {
				try {
					const page = new URL(new URL(url).pathname, deployUrl).href;
					result[url] = await fingerprint(await fetchText(page, fetcher));
				} catch (error) {
					console.warn('IndexNow: could not read a page, skipping its comparison:', error);
				}
			})
		);
	}
	return result;
}

/**
 * Submits the pages that are new or changed since the last accepted submission and returns them.
 * Throws if the sitemap, the store or IndexNow fails; the stored state is then left as it was, so
 * the next deploy submits the same pages again.
 */
export async function submitChangedPages(options: SubmitOptions): Promise<string[]> {
	const { deployUrl, host, key, store, fetch: fetcher = fetch } = options;

	const urls = parseSitemap(
		await fetchText(new URL('/sitemap.xml', deployUrl).href, fetcher),
		host
	);
	if (urls.length === 0) throw new Error(`The sitemap lists no page on ${host}`);

	const previous = await store.get(STATE_KEY, { type: 'json' });
	const current = await fingerprintPages(urls, deployUrl, fetcher);
	const { changed, next } = diffPages(urls, current, previous);

	for (const body of buildRequests(changed, host, key)) {
		const response = await fetcher(ENDPOINT, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json; charset=utf-8' },
			body: JSON.stringify(body),
			signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
		});
		if (!response.ok) {
			throw new Error(`IndexNow returned ${response.status}: ${await response.text()}`);
		}
	}

	await store.setJSON(STATE_KEY, next);
	return changed;
}
