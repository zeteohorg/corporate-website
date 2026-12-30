import { looksPersonal, post, type Month } from './source';

/** Sent by the enquiry form; it must also be set up as a goal in Plausible. */
const GOAL = 'Contact Form: Submit';

export type VisitReport = Awaited<ReturnType<typeof readPlausible>>;

/** Stats API v2: https://plausible.io/docs/stats-api */
export async function readPlausible(
	[baseUrl, apiKey, siteId]: string[],
	[month, previous]: Month[],
	fetcher: typeof fetch
) {
	const url = `${baseUrl.replace(/\/+$/, '')}/api/v2/query`;
	const query = async ({ start, end }: Month, metric: string, dimensions: string[] = []) => {
		const body = {
			site_id: siteId,
			date_range: [start, end],
			metrics: [metric],
			dimensions,
			filters: metric === 'events' ? [['is', 'event:goal', [GOAL]]] : []
		};
		type Answer = { results: { metrics: number[]; dimensions: string[] }[] };
		const { results } = await post<Answer>(url, apiKey, body, fetcher);
		return results
			.map((row) => ({ key: row.dimensions[0] ?? '', count: row.metrics[0] }))
			.filter(({ key }) => !looksPersonal(key))
			.sort((a, b) => b.count - a.count);
	};
	const readTotals = async (metric: string) => {
		const totals = await Promise.all([query(month, metric), query(previous, metric)]);
		return totals.map(([row]) => row?.count ?? 0);
	};
	const [[visitors, visitorsBefore], entryPages, sources, submissions] = await Promise.all([
		readTotals('visitors'),
		query(month, 'visitors', ['visit:entry_page']),
		query(month, 'visitors', ['visit:source']),
		Promise.all([readTotals('events'), query(month, 'events', ['visit:source'])]).then(
			([[now, before], bySource]) => ({ now, before, bySource }),
			// Usually the goal is not set up; the other figures are still of use
			() => undefined
		)
	]);
	return { visitors, visitorsBefore, entryPages, sources, submissions };
}
