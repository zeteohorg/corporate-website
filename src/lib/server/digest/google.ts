import { looksPersonal, post, SourceError, type Month } from './source';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';

/** One search query or one page. */
export type SearchRow = { key: string } & Record<'clicks' | 'impressions' | 'position', number>;

export type SearchReport = Awaited<ReturnType<typeof readGoogle>>;

const base64Url = (bytes: Uint8Array) =>
	btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/, '');

/** https://developers.google.com/identity/protocols/oauth2/service-account#httprest */
async function signAssertion(serviceAccountJson: string, now: number): Promise<string> {
	try {
		const { client_email: iss, private_key } = JSON.parse(serviceAccountJson);
		const der = atob(private_key.replace(/-----[^-]+-----|\s/g, ''));
		const bytes = Uint8Array.from(der, (char) => char.charCodeAt(0));
		const rs256 = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
		const key = await crypto.subtle.importKey('pkcs8', bytes, rs256, false, ['sign']);
		const iat = Math.floor(now / 1000);
		const claims = { iss, scope: SCOPE, aud: TOKEN_URL, iat, exp: iat + 600 };
		const encode = (text: string) => new TextEncoder().encode(text);
		const unsigned = [{ alg: 'RS256', typ: 'JWT' }, claims]
			.map((part) => base64Url(encode(JSON.stringify(part))))
			.join('.');
		const signature = await crypto.subtle.sign(rs256, key, encode(unsigned));
		return `${unsigned}.${base64Url(new Uint8Array(signature))}`;
	} catch {
		// The original message can quote the key
		throw new SourceError('the service account key cannot be used');
	}
}

/** https://developers.google.com/webmaster-tools/v1/searchanalytics/query */
export async function readGoogle(
	[serviceAccountJson, siteUrl]: string[],
	[month, previous]: Month[],
	now: number,
	fetcher: typeof fetch
) {
	const form = new URLSearchParams({
		grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
		assertion: await signAssertion(serviceAccountJson, now)
	});
	const token = await post<{ access_token: string }>(TOKEN_URL, undefined, form, fetcher);
	const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;
	const query = async ({ start, end }: Month, dimensions: string[]) => {
		const body = { startDate: start, endDate: end, dimensions, rowLimit: 5000 };
		type Answer = { rows?: (SearchRow & { keys?: string[] })[] };
		const { rows = [] } = await post<Answer>(url, token.access_token, body, fetcher);
		return rows
			.map(({ keys, ...row }) => ({ ...row, key: keys?.[0] ?? '' }))
			.filter(({ key }) => !looksPersonal(key))
			.sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);
	};
	const [[total], [totalBefore], queries, pages] = await Promise.all([
		query(month, []),
		query(previous, []),
		query(month, ['query']),
		query(month, ['page'])
	]);
	// Sections of a page ("#…") are listed as pages of their own
	const wholePages = pages.filter(({ key }) => !key.includes('#'));
	return { total, totalBefore, queries, pages: wholePages };
}
