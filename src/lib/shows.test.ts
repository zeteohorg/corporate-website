import { describe, expect, it } from 'vitest';
import { eventSchema, formatDates, hasEnded, parseShows, splitShows } from './shows';

const valid = { name: 'Show', start: '2030-05-14', end: '2030-05-16', venue: 'Hall 1' };
const parse = (fields = {}, lang: 'en' | 'ja' = 'en') => {
	const meta = { ...valid, city: 'Tokyo', summary: 'Summary', published: true, ...fields };
	const raw = `---\n${JSON.stringify(meta)}\n---\nBody\n`;
	return parseShows({ '/src/content/shows/en/show.md': raw }, lang);
};

it('ends a show at the end of its last day in Japan', () => {
	expect(hasEnded(valid, Date.parse('2030-05-16T23:59:59+09:00'))).toBe(false);
	expect(hasEnded(valid, Date.parse('2030-05-16T15:00:00Z'))).toBe(true);
});

it('puts the soonest upcoming show first and the latest past show first', () => {
	const shows = [
		{ id: 'later', start: '2030-09-01', end: '2030-09-02' },
		{ id: 'old', start: '2028-01-01', end: '2028-01-02' },
		{ id: 'running', start: '2030-05-14', end: '2030-05-16' },
		{ id: 'recent', start: '2030-04-01', end: '2030-04-02' }
	];
	const { upcoming, past } = splitShows(shows, Date.parse('2030-05-15T12:00:00+09:00'));
	expect(upcoming.map(({ id }) => id)).toEqual(['running', 'later']);
	expect(past.map(({ id }) => id)).toEqual(['recent', 'old']);
});

it('writes a range of dates or a single day', () => {
	expect(formatDates('2030-05-14', '2030-05-16', 'en')).toMatch(/^May 14 ?– ?16, 2030$/);
	expect(formatDates('2030-05-14', '2030-05-16', 'ja')).toMatch(/^2030年5月14日～2030年5月16日$/);
	expect(formatDates('2030-05-14', '2030-05-14', 'en')).toBe('May 14, 2030');
});

describe('parseShows', () => {
	it('reads the published shows of one language', () => {
		expect(parse()).toMatchObject([{ ...valid, slug: 'show', body: 'Body\n' }]);
		expect(parse({}, 'ja')).toEqual([]);
		expect(parse({ published: false })).toEqual([]);
	});

	it.each([
		['a missing field', { venue: '' }, 'venue'],
		['a date in another format', { start: '2030/05/14' }, 'start'],
		['a day that does not exist', { end: '2030-06-31' }, 'end'],
		['an end before the start', { end: '2030-05-13' }, 'ends before']
	])('rejects %s', (_, fields, message) => {
		expect(() => parse(fields)).toThrow(message);
	});
});

it('describes the event for search engines', () => {
	const { startDate, endDate, location } = eventSchema(parse()[0]);
	expect([startDate, endDate]).toEqual(['2030-05-14', '2030-05-16']);
	expect(location).toEqual({ '@type': 'Place', name: 'Hall 1', address: 'Tokyo' });
});
