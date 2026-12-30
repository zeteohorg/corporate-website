// Leaves room for a token request, the reports and the notice in the 30 seconds of a function
const TIMEOUT_MS = 8_000;

/** First and last day of a calendar month, YYYY-MM-DD, both included. */
export type Month = { start: string; end: string };

/** A failure whose message is written here, without a secret or any content, so it can be posted. */
export class SourceError extends Error {}

/** The full calendar month (UTC) that lies `back` months before the given time. */
export function monthBefore(time: number, back: number): Month {
	const date = new Date(time);
	const month = date.getUTCMonth() - back;
	const day = (...monthAndDay: [number, number]) =>
		new Date(Date.UTC(date.getUTCFullYear(), ...monthAndDay)).toISOString().slice(0, 10);
	return { start: day(month, 1), end: day(month + 1, 0) };
}

/** Posts JSON or a form, and reads JSON. Errors name the status only: others can quote a token. */
export async function post<T>(
	url: string,
	token: string | undefined,
	body: URLSearchParams | object,
	fetcher: typeof fetch
): Promise<T> {
	const json = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
	const init = token
		? { headers: json, body: JSON.stringify(body) }
		: { body: body as URLSearchParams };
	const signal = AbortSignal.timeout(TIMEOUT_MS);
	const response = await fetcher(url, { method: 'POST', signal, ...init }).catch(failRequest);
	if (!response.ok) throw new SourceError(`answered ${response.status}`);
	return response.json().catch(failRequest);
}

function failRequest(error: unknown): never {
	throw new SourceError(`request failed, ${error instanceof Error ? error.name : 'unknown'}`);
}

// Posts are named after their date, which has as many digits as a phone number. A date that
// continues another number is not removed: it can be part of a phone number.
const DATE = /(?<!\d[\s-]?)20\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?!\d)/g;

/** Someone can type an e-mail address or a phone number into a search box or a link. */
export const looksPersonal = (text: string) =>
	/@|%40|\d(?:[\s-]?\d){7,}/i.test(text.replace(DATE, ''));
