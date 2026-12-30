import { describe, expect, it } from 'vitest';
import { formatReviewDate, pageLink } from '../../../../lib/components/guide/guide';
import { findFigures, tsText } from '../../../../lib/facts/copy-check';
import { fact } from '../../../../lib/facts/registry';
import { navGroups, prerenderEntries } from '../../../../lib/pages/registry';
import type { Language } from '../../../../lib/utils/language';
import { load } from './+page';
import { ja } from './copy';
import source from './copy.ts?raw';

const open = (lang: string) => load({ params: { lang } } as Parameters<typeof load>[0]);
const places = (lang: Language) =>
	navGroups(lang)
		.find(({ group }) => group === 'places')
		?.items.map(({ href }) => href);

describe('hospitals page', () => {
	it('exists in Japanese only', () => {
		expect(open('ja')).toBeUndefined();
		expect(() => open('en')).toThrow(expect.objectContaining({ status: 404 }));
		expect(prerenderEntries()).toContain('/ja/industries/hospitals/');
		expect(prerenderEntries()).not.toContain('/en/industries/hospitals/');
	});

	it('is in the Japanese place menu and not in the English one', () => {
		expect(places('ja')).toContain(pageLink(ja.pageId, 'ja').href);
		expect(places('en')).not.toContain('/en/industries/hospitals/');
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
		for (const { headers, rows } of ja.sections.flatMap(({ table }) => table ?? [])) {
			for (const row of rows) {
				expect(row).toHaveLength(headers.length);
				for (const cell of row) {
					if (typeof cell !== 'string') cell.facts.forEach((id) => expect(fact(id)).toBeDefined());
				}
			}
		}
	});

	it('is about the work of staff, not about the people cared for', () => {
		expect(JSON.stringify(ja)).not.toMatch(/患者|入居者|利用者|入所者/);
	});

	it('has no figure typed by hand', () => {
		expect(findFigures(tsText(source))).toEqual([]);
	});
});
