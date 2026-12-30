import { sendNotice, type NoticeOptions } from './matrix';

const API = 'https://api.netlify.com/api/v1';
const PAGE_SIZE = 100;
const TIMEOUT_MS = 10_000;
const STATE_KEY = 'last-check';

/** Result of the last check, in milliseconds since 1970. */
export interface SpamState {
	checkedAt: number;
	/** When the newest spam entry seen so far was received; 0 if there was none. */
	newest: number;
}

/** The two methods used from a Netlify Blobs store. */
export interface SpamStore {
	get(key: string, options: { type: 'json' }): Promise<SpamState | null>;
	setJSON(key: string, value: SpamState): Promise<unknown>;
}

export interface SpamCheckOptions {
	siteId: string;
	apiToken: string;
	formName: string;
	store: SpamStore;
	matrix: Pick<NoticeOptions, 'homeserverUrl' | 'accessToken' | 'roomId'>;
	now?: number;
	fetch?: typeof fetch;
}

/** A failure whose message is written here, without a token or any content, so it can be posted. */
class SpamCheckError extends Error {}

/** Reads every page of an API list. Errors name the status only, never the answer's content. */
async function listAll<T>(path: string, apiToken: string, fetcher: typeof fetch): Promise<T[]> {
	const items: T[] = [];
	for (let page = 1; ; page++) {
		const url = new URL(API + path);
		url.searchParams.set('page', String(page));
		url.searchParams.set('per_page', String(PAGE_SIZE));
		let response: Response;
		let body: unknown;
		try {
			response = await fetcher(url.href, {
				headers: { Authorization: `Bearer ${apiToken}` },
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			body = response.ok ? await response.json() : undefined;
		} catch (error) {
			// Only the error's name: the message can quote the token or a submission
			const name = error instanceof Error ? error.name : 'unknown';
			throw new SpamCheckError(`the host API request failed (${name})`);
		}
		if (!response.ok) throw new SpamCheckError(`the host API answered ${response.status}`);
		if (!Array.isArray(body)) throw new SpamCheckError('the host API did not return a list');
		items.push(...body);
		// https://docs.netlify.com/api-and-cli-guides/api-guides/get-started-with-api/#pagination
		if (!/rel="?next"?/.test(response.headers.get('link') ?? '')) return items;
	}
}

/** When each spam entry of the form was received. Nothing else of a submission is kept. */
async function spamTimes({ siteId, apiToken, formName, fetch: fetcher = fetch }: SpamCheckOptions) {
	const forms = await listAll<{ id: string; name: string }>(
		`/sites/${encodeURIComponent(siteId)}/forms`,
		apiToken,
		fetcher
	);
	const form = forms.find(({ name }) => name === formName);
	if (!form) throw new SpamCheckError(`the site has no form named ${formName}`);
	const entries = await listAll<{ created_at: string }>(
		`/forms/${encodeURIComponent(form.id)}/submissions?state=spam`,
		apiToken,
		fetcher
	);
	return entries.map((entry) => Date.parse(entry.created_at)).filter((time) => !isNaN(time));
}

const formatTime = (time: number) =>
	`${new Date(time).toISOString().slice(0, 16).replace('T', ' ')} UTC`;

export function buildSpamNotice(count: number, since: number | undefined, formName: string) {
	return [
		`${count} new spam ${count === 1 ? 'entry' : 'entries'} for ${formName}`,
		since === undefined ? 'Since: the start (first check)' : `Since: ${formatTime(since)}`,
		'A real enquiry can be filed as spam by mistake. To look: Netlify dashboard > this site > ' +
			`Forms > ${formName} > switch the list to spam submissions`
	].join('\n');
}

/**
 * Posts a notice if spam arrived since the last check, and returns the number of new entries.
 * Entries are compared by time, not by the length of the list: deleting old spam would otherwise
 * hide new spam. Throws if the API, the store or Matrix fails; the stored state is then left as it
 * was, so the next check counts the same entries again.
 */
export async function checkSpam(options: SpamCheckOptions): Promise<number> {
	const { store, formName, matrix, now = Date.now(), fetch: fetcher } = options;
	const previous = await store.get(STATE_KEY, { type: 'json' });
	const times = await spamTimes(options);
	const last = previous?.newest ?? 0;
	const count = times.filter((time) => time > last).length;
	const newest = times.reduce((a, b) => Math.max(a, b), last);

	if (count > 0) {
		await sendNotice({
			...matrix,
			// The same entries give the same id, so a repeated check cannot post twice
			txnId: `spam-${last}-${newest}`,
			text: buildSpamNotice(count, previous?.checkedAt, formName),
			fetch: fetcher
		});
	}
	await store.setJSON(STATE_KEY, { checkedAt: now, newest });
	return count;
}

/**
 * Posts that the check failed, so that a broken check does not look like a day without spam.
 * Throws if Matrix fails.
 */
export async function reportFailure(
	error: unknown,
	{ matrix, now = Date.now(), fetch: fetcher }: Pick<SpamCheckOptions, 'matrix' | 'now' | 'fetch'>
): Promise<void> {
	// The message of any other error comes from a library and could quote anything
	const reason = error instanceof SpamCheckError ? error.message : 'see the function log';
	await sendNotice({
		...matrix,
		// One id per day (UTC), so a retry does not post again
		txnId: `spam-check-failed-${new Date(now).toISOString().slice(0, 10)}`,
		text: `The spam check failed: ${reason}`,
		fetch: fetcher
	});
}
