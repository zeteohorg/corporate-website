import { sendNotice } from '../matrix';
import { readBing } from './bing';
import { readGoogle, type SearchReport, type SearchRow } from './google';
import { readPlausible, type VisitReport } from './plausible';
import { monthBefore, SourceError } from './source';

const TOP = 5;
const MAX_LENGTH = 60;
/** Last position on the first page of results. */
const FIRST_PAGE = 10;
/** Below this, a page was shown too rarely for a suggestion. */
const MIN_IMPRESSIONS = 20;

type Env = Record<string, string | undefined>;
const PLAUSIBLE_SETTINGS = ['PLAUSIBLE_BASE_URL', 'PLAUSIBLE_API_KEY', 'PLAUSIBLE_SITE_ID'];
/** A report, or why there is none. Undefined when the source is not set up. */
type Result<T> = { report?: T; failed?: string } | undefined;

/** One short line without the scheme of an address, so that no value can break the layout. */
function shorten(key: string): string {
	const line = key.replace(/^https?:\/\//, '').replace(/\s+/g, ' ');
	return line.length > MAX_LENGTH ? `${line.slice(0, MAX_LENGTH - 1)}…` : line;
}

function compare(now = 0, before = 0): string {
	const percent = Math.round(((now - before) / before) * 100);
	return `${now} (before: ${before}${before ? `, ${percent < 0 ? '' : '+'}${percent}%` : ''})`;
}

function list<T extends { key: string }>(label: string, rows: T[], value: (row: T) => unknown) {
	const items = rows.slice(0, TOP).map((row) => `${shorten(row.key)} (${value(row)})`);
	return `${label}: ${items.join('; ') || 'none'}`;
}

// Full-width and half-width forms, case and spaces do not matter in a brand term
const normalise = (text: string) => text.normalize('NFKC').toLowerCase().replace(/\s/g, '');

const mostShown = (rows: SearchRow[], filter: (row: SearchRow) => boolean) =>
	rows.filter(filter).sort((a, b) => b.impressions - a.impressions);
const isLow = ({ position }: SearchRow) => position > FIRST_PAGE;
const isUnclicked = ({ clicks }: SearchRow) => clicks === 0;

/**
 * At most three suggestions, one for each rule, in this order:
 * 1. The page shown most often in Google at an average position worse than 10: improve its content.
 * 2. The page shown most often at position 10 or better without a click: rewrite its title.
 * 3. Fewer form submissions than the month before, or none despite visitors: check the way there.
 * Rules 1 and 2 ignore pages shown fewer than MIN_IMPRESSIONS times.
 */
function suggest(pages: SearchRow[] = [], visits?: VisitReport): string[] {
	const suggestions: string[] = [];
	const shown = pages.filter(({ impressions }) => impressions >= MIN_IMPRESSIONS);
	const [low] = mostShown(shown, isLow);
	if (low) suggestions.push(`Improve the content of ${shorten(low.key)} (position worse than 10)`);
	const [unclicked] = mostShown(shown, (row) => isUnclicked(row) && !isLow(row));
	if (unclicked) suggestions.push(`Rewrite title and description of ${shorten(unclicked.key)}`);
	const { now = 0, before = 0 } = visits?.submissions ?? {};
	if (visits?.submissions && (now < before || (now === 0 && visits.visitors > 0))) {
		const entry = visits.entryPages[0];
		const from = entry ? ` from the top entry page ${shorten(entry.key)}` : '';
		suggestions.push(`Check the way${from} to the form (submissions: ${now}, before: ${before})`);
	}
	return suggestions;
}

/** At most 19 lines: 1 for the title, 5 + 1 + 4 for the sources, 4 for suggestions, 4 empty. */
function buildDigest(
	[month, previous]: string[],
	brandTerms: string[],
	[google, bing, plausible]: [Result<SearchReport>, Result<never>, Result<VisitReport>]
): string {
	const terms = brandTerms.map(normalise).filter(Boolean);
	const label = terms.length ? 'without brand terms' : '(no brand terms set)';
	const isUnbranded = ({ key }: SearchRow) => !terms.some((term) => normalise(key).includes(term));
	const section = <T>(name: string, result: Result<T>, lines: (report: T) => string[]) => {
		if (!result) return [];
		if (!result.report) return ['', `${name}: unavailable (${result.failed})`];
		return ['', ...lines(result.report)];
	};
	const clicks = (row: SearchRow) => `${row.clicks} clicks, ${row.impressions} shown`;
	const rank = (row: SearchRow) => `${row.position.toFixed(1)}, ${row.impressions} shown`;
	const count = (row: { count: number }) => row.count;
	const suggestions = suggest(google?.report?.pages, plausible?.report);
	return [
		`Website digest for ${month}, compared with ${previous}`,
		...section('Google search', google, ({ total, totalBefore, queries, pages }) => [
			`Google search: clicks ${compare(total?.clicks, totalBefore?.clicks)}, impressions ${compare(total?.impressions, totalBefore?.impressions)}`,
			list(`Top queries ${label}`, queries.filter(isUnbranded), clicks),
			list('Top pages', pages, clicks),
			list('Pages with an average position worse than 10', mostShown(pages, isLow), rank),
			list('Pages shown but never clicked', mostShown(pages, isUnclicked), clicks)
		]),
		...section('Bing search', bing, () => []),
		...section('Visits', plausible, ({ submissions, ...visits }) => [
			`Visitors: ${compare(visits.visitors, visits.visitorsBefore)}`,
			list('Top entry pages', visits.entryPages, count),
			list('Top sources', visits.sources, count),
			submissions
				? list(
						`Form submissions: ${compare(submissions.now, submissions.before)}, by source`,
						submissions.bySource,
						count
					)
				: 'Form submissions: unavailable (is the goal set up?)'
		]),
		'',
		suggestions.length ? 'Suggestions (pick at most two):' : 'Suggestions: none this month',
		...suggestions.map((text, index) => `${index + 1}. ${text}`)
	].join('\n');
}

/** Reads one source. Never throws: a missing setting or a failure is logged. */
async function collect<T>(
	name: string,
	env: Env,
	needed: string[],
	read: (settings: string[]) => Promise<T>
): Promise<Result<T>> {
	const missing = needed.filter((key) => !env[key]);
	if (missing.length) {
		console.log(`Monthly digest: ${name} skipped, not set: ${missing.join(', ')}`);
		return undefined;
	}
	try {
		return { report: await read(needed.map((key) => env[key] ?? '')) };
	} catch (error) {
		// The message of any other error could quote anything
		const failed = error instanceof SourceError ? error.message : 'unexpected answer';
		console.error(`Monthly digest: ${name} failed: ${failed}`);
		return { failed };
	}
}

/** Posts the digest of the last full month. Never throws. */
export async function runDigest(env: Env, now = Date.now(), fetcher = fetch): Promise<void> {
	const { MATRIX_HOMESERVER_URL: homeserverUrl, MATRIX_ACCESS_TOKEN: accessToken } = env;
	const roomId = env.MATRIX_ROOM_ID;
	if (!homeserverUrl || !accessToken || !roomId) {
		console.log('Monthly digest: not configured, nothing sent');
		return;
	}
	const months = [monthBefore(now, 1), monthBefore(now, 2)];
	const results = await Promise.all([
		collect('Google search', env, ['GSC_SERVICE_ACCOUNT_JSON', 'GSC_SITE_URL'], (settings) =>
			readGoogle(settings, months, now, fetcher)
		),
		collect('Bing search', env, ['BING_WEBMASTER_API_KEY'], readBing),
		collect('Visits', env, PLAUSIBLE_SETTINGS, (settings) =>
			readPlausible(settings, months, fetcher)
		)
	]);
	if (!results.some(Boolean)) return;

	const names = months.map(({ start }) => start.slice(0, 7));
	// One id per month, so a retry does not post again
	const txnId = `digest-${names[0]}`;
	try {
		const brandTerms = (env.DIGEST_BRAND_TERMS ?? '').split(',');
		const text = buildDigest(names, brandTerms, results);
		await sendNotice({ homeserverUrl, accessToken, roomId, txnId, text, fetch: fetcher });
		console.log('Monthly digest: posted');
	} catch (error) {
		// sendNotice's messages hold neither the token nor the notice
		const reason = error instanceof Error ? error.message : 'unknown';
		console.error(`Monthly digest: not posted: ${reason}`);
	}
}
