import * as YAML from 'yaml';
import { z } from 'zod';
import type { Language } from './utils/language';

/**
 * Trade shows. One file per show and language, `src/content/shows/{en,ja}/<slug>.md`;
 * the body says what is shown at the booth. The same slug in both languages links the two pages.
 */
// Built inside a function so that the browser bundle can drop it, and zod with it.
const frontmatterSchema = () =>
	z
		.strictObject({
			name: z.string().min(1),
			/** First and last day, YYYY-MM-DD */
			start: z.iso.date(),
			end: z.iso.date(),
			venue: z.string().min(1),
			city: z.string().min(1),
			booth: z.string().optional(),
			officialUrl: z.url().optional(),
			/** Slug of the related news post in the same language */
			news: z.string().optional(),
			summary: z.string().min(1),
			published: z.boolean()
		})
		.refine(({ start, end }) => start <= end, 'The show ends before it starts');

/** `dates` is written at build time, so that every browser shows the same text. */
type Frontmatter = z.infer<ReturnType<typeof frontmatterSchema>>;
export type Show = Frontmatter & { slug: string; dates: string; body: string };

/** "November 11 – 13, 2026", "2026年11月11日～2026年11月13日"; one date for a one-day show. */
export function formatDates(start: string, end: string, lang: Language): string {
	const format = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' });
	const days = [new Date(start), new Date(end)] as const;
	// The Japanese range of Intl falls back to 2026/11/11
	if (lang === 'ja' && start !== end) return days.map((day) => format.format(day)).join('～');
	return format.formatRange(...days).replace(/[\u2009\u202f]/g, ' ');
}

/** Published shows of a language, from raw glob modules. Throws on a file with wrong front matter. */
export function parseShows(modules: Record<string, unknown>, lang: Language): Show[] {
	return Object.entries(modules)
		.filter(([path]) => path.includes(`/shows/${lang}/`))
		.map(([path, raw]) => {
			const [, frontmatter = '', body = ''] =
				String(raw).match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/) ?? [];
			const { data, error } = frontmatterSchema().safeParse(YAML.parse(frontmatter));
			if (error) throw new Error(`${path}: ${z.prettifyError(error)}`);
			const slug = path.split('/').pop()!.replace(/\.md$/, '');
			return { ...data, slug, dates: formatDates(data.start, data.end, lang), body };
		})
		.filter(({ published }) => published);
}

/** For load functions and endpoints: runs at build time only. */
export function loadShows(lang: Language): Show[] {
	const modules = import.meta.glob('/src/content/shows/*/*.md', {
		eager: true,
		query: '?raw',
		import: 'default'
	});
	return parseShows(modules, lang);
}

/** A show ends at the end of its last day in Japan, wherever the visitor is. */
export function hasEnded(show: Pick<Show, 'end'>, now: number): boolean {
	return now >= Date.parse(`${show.end}T24:00:00+09:00`);
}

/** Not ended: soonest first. Past: latest first. */
export function splitShows<T extends Pick<Show, 'start' | 'end'>>(shows: T[], now: number) {
	const byStart = [...shows].sort(
		(a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end)
	);
	return {
		upcoming: byStart.filter((show) => !hasEnded(show, now)),
		past: byStart.filter((show) => hasEnded(show, now)).reverse()
	};
}

/** schema.org data of a show page. */
export function eventSchema(show: Show) {
	return {
		'@context': 'https://schema.org',
		'@type': 'Event',
		name: show.name,
		startDate: show.start,
		endDate: show.end,
		location: { '@type': 'Place', name: show.venue, address: show.city }
	};
}
