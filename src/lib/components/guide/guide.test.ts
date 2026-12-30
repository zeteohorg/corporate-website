import { describe, expect, it } from 'vitest';
import type { Page } from '../../pages/registry';
import { formatReviewDate, pageLink } from './guide';

const list: Page[] = [
	{ id: 'one', path: '/group/one/', langs: ['ja'], label: { en: 'One', ja: '一' } }
];

describe('pageLink', () => {
	it('gives the label and address in the language', () => {
		expect(pageLink('one', 'ja', list)).toEqual({ id: 'one', label: '一', href: '/ja/group/one/' });
	});

	it('rejects an unknown page and a page missing in the language', () => {
		expect(() => pageLink('two', 'ja', list)).toThrow('"two"');
		expect(() => pageLink('one', 'en', list)).toThrow('"en"');
	});
});

describe('formatReviewDate', () => {
	it('writes the date in the language of the page', () => {
		expect(formatReviewDate('2026-01-31', 'ja')).toBe('2026年1月31日');
		expect(formatReviewDate('2026-01-31', 'en')).toBe('January 31, 2026');
	});

	it('rejects an invalid date', () => {
		expect(() => formatReviewDate('2026-13-01', 'ja')).toThrow();
	});
});
