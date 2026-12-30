import { describe, expect, it } from 'vitest';
import { formatReviewDate, pageLink } from '../../../../lib/components/guide/guide';
import { findFigures, tsText } from '../../../../lib/facts/copy-check';
import { fact } from '../../../../lib/facts/registry';
import { prerenderEntries } from '../../../../lib/pages/registry';
import { load } from './+page';
import { ja } from './copy';
import source from './copy.ts?raw';

const open = (lang: string) => load({ params: { lang } } as Parameters<typeof load>[0]);
const tables = ja.sections.flatMap(({ table }) => table ?? []);

describe('positioning-without-gps guide', () => {
	it('exists in Japanese only', () => {
		expect(open('ja')).toBeUndefined();
		expect(() => open('en')).toThrow(expect.objectContaining({ status: 404 }));
		expect(pageLink(ja.pageId, 'ja').href).toBe('/ja/guides/positioning-without-gps/');
		expect(prerenderEntries()).not.toContain('/en/guides/positioning-without-gps/');
	});

	it('has a two-sentence answer and a question for every heading', () => {
		expect(ja.answer.match(/。/g)).toHaveLength(2);
		for (const text of [ja.title, ...ja.sections.map(({ heading }) => heading)]) {
			expect(text).toMatch(/？$/);
		}
	});

	it('has valid links, facts, review date and table rows', () => {
		for (const id of ja.related) expect(() => pageLink(id, 'ja')).not.toThrow();
		expect(() => formatReviewDate(ja.reviewedOn, 'ja')).not.toThrow();
		for (const { headers, rows } of tables) {
			for (const row of rows) {
				expect(row).toHaveLength(headers.length);
				for (const cell of row) {
					if (typeof cell !== 'string') cell.facts.forEach((id) => expect(fact(id)).toBeDefined());
				}
			}
		}
	});

	it('has no figure typed by hand', () => {
		expect(findFigures(tsText(source))).toEqual([]);
	});
});
