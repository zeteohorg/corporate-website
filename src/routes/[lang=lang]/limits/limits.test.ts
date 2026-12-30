import { describe, expect, it } from 'vitest';
import { formatReviewDate, pageLink } from '../../../lib/components/guide/guide';
import type { GuideContent } from '../../../lib/components/guide/types';
import { findFigures, tsText } from '../../../lib/facts/copy-check';
import { fact } from '../../../lib/facts/registry';
import { en, ja } from './copy';
import source from './copy.ts?raw';

/** Everything both languages must share: sections, table sizes, facts and list lengths */
const shape = ({ sections }: GuideContent) =>
	sections.map(({ id, paragraphs, list, table }) => ({
		id,
		paragraphs: paragraphs.length,
		items: list?.items.length,
		rows: table?.rows.map((row) => row.map((cell) => (typeof cell === 'string' ? '' : cell.facts)))
	}));

describe('limits page', () => {
	it('states the same limits in both languages', () => {
		expect(shape(en)).toEqual(shape(ja));
	});

	it.each([
		['en', en],
		['ja', ja]
	] as const)('%s: has valid links, review date, facts and table rows', (lang, content) => {
		expect(pageLink(content.pageId, lang).href).toBe(`/${lang}/limits/`);
		for (const id of content.related) expect(() => pageLink(id, lang)).not.toThrow();
		expect(() => formatReviewDate(content.reviewedOn, lang)).not.toThrow();
		for (const { headers, rows } of content.sections.flatMap(({ table }) => table ?? [])) {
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
