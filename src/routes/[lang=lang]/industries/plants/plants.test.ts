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

describe('plants page', () => {
	it('exists in Japanese only', () => {
		expect(open('ja')).toBeUndefined();
		expect(() => open('en')).toThrow(expect.objectContaining({ status: 404 }));
		expect(prerenderEntries()).toContain('/ja/industries/plants/');
		expect(prerenderEntries()).not.toContain('/en/industries/plants/');
	});

	it('is in the Japanese place menu and not in the English one', () => {
		expect(places('ja')).toContain(pageLink(ja.pageId, 'ja').href);
		expect(places('en')).not.toContain('/en/industries/plants/');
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

	it('has no figure typed by hand', () => {
		expect(findFigures(tsText(source))).toEqual([]);
	});

	it('does not present any device as approved for explosion-protection zones', () => {
		const devices = ja.sections.find(({ id }) => id === 'devices');
		expect(devices?.paragraphs.join('')).toContain('要件を満たすことを示すものではありません');
		expect(JSON.stringify(ja)).not.toMatch(/防爆(対応|認証|仕様)/);
	});
});
