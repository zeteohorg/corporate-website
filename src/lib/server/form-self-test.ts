import { buildBody } from '../components/enquiry/fields';
import { sendNotice, type NoticeOptions } from './matrix';

const TIMEOUT_MS = 10_000;
const PAGE = '/en/';

export interface SelfTestOptions {
	/** Main address of the live site. */
	siteUrl: string;
	/** Address the test enquiry is sent from. */
	email: string;
	matrix: Pick<NoticeOptions, 'homeserverUrl' | 'accessToken' | 'roomId'>;
	now?: number;
	fetch?: typeof fetch;
}

/** The body EnquiryForm.svelte posts when a visitor fills in only what is required. */
export function buildTestBody(email: string): string {
	const data = new FormData();
	const fields = {
		'form-name': 'contact-form',
		lang: 'en',
		sf_test: '1',
		'bot-field': '',
		'inquiry-type': 'other',
		name: 'Form self-test',
		email,
		company: 'Form self-test',
		'job-title': '',
		headcount: '',
		'hear-about-us': '',
		message: ''
	};
	for (const [name, value] of Object.entries(fields)) data.set(name, value);
	return buildBody(data, PAGE, '');
}

/** Posts the test enquiry. Returns why it failed, or undefined if the host accepted it. */
async function postTest({ siteUrl, email, fetch: fetcher = fetch }: SelfTestOptions) {
	try {
		const response = await fetcher(new URL(PAGE, siteUrl).href, {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body: buildTestBody(email),
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		return response.ok ? undefined : `the host answered ${response.status}`;
	} catch (error) {
		return `no answer (${error instanceof Error ? error.name : 'unknown'})`;
	}
}

/**
 * Sends one test enquiry through the live form and posts a notice if it fails. Returns the reason
 * of the failure, or undefined. Throws only if the notice cannot be posted.
 */
export async function testForm(options: SelfTestOptions): Promise<string | undefined> {
	const { matrix, now = Date.now(), fetch: fetcher } = options;
	const failure = await postTest(options);
	if (failure) {
		await sendNotice({
			...matrix,
			txnId: `form-self-test-${now}`,
			text: `The contact form is broken: the monthly self-test failed\nReason: ${failure}`,
			fetch: fetcher
		});
	}
	return failure;
}
