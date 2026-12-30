import { describe, expect, it } from 'vitest';
import { formatReviewDate, pageLink } from '../../../lib/components/guide/guide';
import { findFigures, tsText } from '../../../lib/facts/copy-check';
import { fact } from '../../../lib/facts/registry';
import * as copy from './copy';
import source from './copy.ts?raw';

const { itemRows, items, statusLabels } = copy;

describe('itemRows', () => {
	it('writes the status of each item in the language of the page', () => {
		const [first] = items;
		const list = [
			{ ...first, status: 'available' as const },
			{ ...first, status: 'on-request' as const },
			{ ...first, status: 'planned' as const },
			first
		];
		const statuses = (lang: 'en' | 'ja') => itemRows(lang, list).map((row) => row[2]);
		expect(statuses('en')).toEqual(['Available', 'On request', 'Planned', 'Ask us']);
		expect(statuses('ja')).toEqual(Object.values(statusLabels.ja));
		expect(itemRows('ja', [first])[0].slice(0, 2)).toEqual([first.ja.name, first.ja.question]);
	});
});

it.each([
	[
		'en',
		'“Ask us” means that we have not published an answer for use inside another company’s product, even where we publish one for use on a site. It does not mean that the item is available.'
	],
	[
		'ja',
		'「お問い合わせください」は、他社の製品に組み込む場合の回答を、当社がまだ公開していない項目です。現場で使う場合の情報を公開している項目も含まれます。提供をお約束するものではありません。'
	]
] as const)('limits "%s: ask us" to use inside another product', (lang, explanation) => {
	const needs = copy[lang].sections.find(({ id }) => id === 'needs');
	expect(needs?.paragraphs?.[1]).toBe(explanation);
	expect(explanation).toContain(statusLabels[lang].ask);
	for (const id of ['processing', 'devices']) {
		expect(items.find((item) => item.id === id)?.status).toBe('ask');
	}
});

describe.each(['en', 'ja'] as const)('embed page (%s)', (lang) => {
	const content = copy[lang];

	it('is registered and sends enquiries through the embed door', () => {
		expect(pageLink(content.pageId, lang).href).toBe(`/${lang}/embed/`);
		expect(content.door).toBe('embed');
	});

	it('has a two-sentence answer and a question for every heading', () => {
		expect(content.answer.match(lang === 'ja' ? /。/g : /\.(?= |$)/g)).toHaveLength(2);
		for (const text of [content.title, ...content.sections.map(({ heading }) => heading)]) {
			expect(text).toMatch(/[?？]$/);
		}
	});

	it('has valid links, facts, review date and table rows', () => {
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
});

it('has no figure typed by hand', () => {
	expect(findFigures(tsText(source))).toEqual([]);
});
