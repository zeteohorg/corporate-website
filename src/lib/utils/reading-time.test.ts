import { describe, expect, it } from 'vitest';
import { formatReadingTime } from './reading-time';

const cells = Array.from({ length: 200 }, (_, i) => `word${i}`);
const plain = cells.join(' ');
const row = (cell: string) => `<tr>\n\t<td class="px-4 py-2">${cell}</td>\n</tr>`;

describe('formatReadingTime', () => {
	it.each(['en', 'ja'])('gives the same time with and without table markup (%s)', (locale) => {
		const table = `<table class="w-full text-left">\n${cells.map(row).join('\n')}\n</table>`;
		expect(formatReadingTime(table, locale)).toBe(formatReadingTime(plain, locale));
	});

	it('keeps the words of cells that have no space between them apart', () => {
		const table = cells.map((cell) => `<td>${cell}</td>`).join('');
		expect(formatReadingTime(`${table} more`)).toBe('2 min read');
	});

	it('rounds up to whole minutes in the language of the page', () => {
		expect(formatReadingTime(plain)).toBe('1 min read');
		expect(formatReadingTime(`${plain} more`)).toBe('2 min read');
		expect(formatReadingTime(plain, 'ja')).toBe('約1分で読めます');
	});
});
