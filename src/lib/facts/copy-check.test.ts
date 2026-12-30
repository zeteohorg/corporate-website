import { describe, expect, it } from 'vitest';
import {
	compareWithBaseline,
	findFigures,
	findStaleReviews,
	findUnregistered,
	findWording,
	postText,
	svelteText,
	tsText,
	type Violation
} from './copy-check';
import type { Fact } from './registry';

const line = (text: string) => [{ text, line: 1 }];
const figures = (text: string) => findFigures(line(text)).map((f) => `${f.value} ${f.unit}`);
const texts = (segments: { text: string }[]) => segments.map(({ text }) => text);

describe('wording', () => {
	const phrases = ['track people', '追跡'];

	it('finds a phrase in any case, across line breaks', () => {
		expect(findWording([{ text: 'We\nTrack\n people', line: 5 }], phrases)).toEqual([
			{ text: 'track people', line: 6 }
		]);
		expect(findWording(line('位置を追跡し、追跡します'), phrases)).toHaveLength(2);
	});

	it('stays silent on other text', () => {
		expect(findWording(line('A track record people trust 位置測位'), phrases)).toEqual([]);
	});
});

describe('figures', () => {
	it.each([
		['Accuracy of 1–3 m', '1-3 m'],
		['測位精度１〜３ｍ', '1-3 m'],
		['誤差3m以内', '3 m'],
		['from 2 to 5 centimetres', '2-5 cm'],
		['up to 1,200 m²', '1200 m2'],
		['30% less, -5.50 ％', '30 %|5.5 %'],
		['a 10-minute setup', '10 minutes'],
		['30分で完了', '30 minutes'],
		['1日で導入', '1 days'],
		['3営業日以内に返信', '3 days'],
		['covers 12 floors', '12 floors'],
		['生産性が2倍', '2 times'],
		['時間を3分の1に', '3 分の1'],
		['10名以内', '10 名'],
		['資本金1,530万円', '15300000 JPY'],
		['worked 42h 15m', '42 h 15m'],
		['1日30分の削減', '30 minutes'],
		['1日5時間を削減', '5 hours'],
		['2026年10月6日30%削減', '30 %']
	])('finds the figure in "%s"', (text, expected) => {
		expect(figures(text).join('|')).toBe(expected);
	});

	it.each([
		'2025年1月26日、10月6日(火)〜9日',
		'15日に発表',
		'January 26, 2025 / 2025-02-14',
		'10時30分開始、03-1234-5678',
		'〒104-0028 2丁目1-1 12階, 12th floor',
		'v2.5, Industrie 4.0, Tokyo5G, 3D',
		'1日の作業',
		'3分野、10時間帯',
		'$5M',
		'1920×1072',
		'w-[50%] md:h-[calc(100%-2rem)]',
		'https://example.com/3-days'
	])('stays silent on "%s"', (text) => {
		expect(figures(text)).toEqual([]);
	});
});

describe('registry', () => {
	const text = { en: '1–3 m', ja: '1-3m' };
	const fact: Fact = { id: 'range', kind: 'figure', value: '1-3', unit: 'm', text, usedIn: ['a'] };

	it('accepts the same value and unit in a listed file, in any notation', () => {
		expect(findUnregistered('a', line('1–3 metres, 1〜3メートル'), [fact])).toEqual([]);
	});

	it('reports another value, another unit and a file that is not listed', () => {
		expect(texts(findUnregistered('a', line('4 m, 1-3 cm'), [fact]))).toEqual(['4 m', '1-3 cm']);
		expect(findUnregistered('b', line('1-3 m'), [fact])[0].hint).toContain('"range"');
	});
});

describe('visible text', () => {
	it('reads markup, readable attributes and strings, not code or styles', () => {
		const source = `<script lang="ts">
	import x from './3 m';
	// 4 m
	type A = '5 m';
	const item = { label: 'Six' as string, '--x': '7%' };
</script>
<!-- 8 m -->
<p class="w-[9%]" title="Tip">within <b>3</b>{' '}m {item.label}</p>
<svg width="10%"></svg>
<Card class="11%" text={\`\${x} days\`} />
<style>p { width: 12%; }</style>`;
		expect(svelteText(source)).toEqual([
			{ text: 'Six', line: 5 },
			{ text: 'Tip', line: 8 },
			{ text: 'within 3 m {}', line: 8 },
			{ text: '{}', line: 10 },
			{ text: '{} days', line: 10 }
		]);
	});

	it('reads the strings of a TypeScript file', () => {
		const source = `import type { T } from './t';\nexport const en: T = { a: 'One' };`;
		expect(tsText(source)).toEqual([{ text: 'One', line: 2 }]);
	});

	it('ignores HTML comments in a post', () => {
		const found = findWording(postText('<!-- 追跡\n -->\n追跡'), ['追跡']);
		expect(found).toEqual([{ text: '追跡', line: 3 }]);
	});
});

describe('baseline', () => {
	const violation: Violation = { file: 'a', rule: 'figure', text: '4 m', line: 1 };

	it('accepts one occurrence per entry and reports one more of the same text', () => {
		const result = compareWithBaseline([violation, violation, violation], [violation, violation]);
		expect(result).toEqual({ added: [violation], remaining: 2, fixed: 0 });
	});

	it('counts entries that are gone', () => {
		expect(compareWithBaseline([], [violation])).toEqual({ added: [], remaining: 0, fixed: 1 });
	});
});

describe('review dates', () => {
	const stale = (source: string) => findStaleReviews(source, '2026-12-31');

	it('reports a date older than twelve months, as a field or a constant', () => {
		expect(stale("reviewedOn: '2025-12-30'")).toEqual(['2025-12-30']);
		expect(stale("const reviewedOn = '2024-02-29';")).toEqual(['2024-02-29']);
	});

	it('accepts a date up to twelve months old', () => {
		expect(stale("reviewedOn: '2025-12-31'")).toEqual([]);
		expect(stale('reviewedOn: string')).toEqual([]);
	});
});
