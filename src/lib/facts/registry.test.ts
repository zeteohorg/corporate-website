import { describe, expect, it } from 'vitest';
import rawFacts from './facts.json';
import { allFacts, fact, factText, parseFacts } from './registry';

/** Paths only (nothing is loaded), from the repository root */
const sourceFiles = new Set(
	Object.keys(import.meta.glob('/src/**/*.{ts,svelte}')).map((path) => path.slice(1))
);

/** Loads the text of a source file, not the module */
const loadSource = import.meta.glob<string>('/src/**/*.{ts,svelte}', {
	query: '?raw',
	import: 'default'
});
const sourcesOf = (paths: string[]) => Promise.all(paths.map((path) => loadSource[`/${path}`]()));

const statement = {
	id: 'sample-fact',
	kind: 'statement',
	text: { en: 'Sample', ja: '見本' },
	usedIn: ['README.md']
};
const figure = { ...statement, kind: 'figure', value: '3', unit: 'm' };

/** Same number, different notation: 1–3 / 1-3 and 15,300,000 / 1,530万 */
const normalize = (text: string) =>
	text
		.replace(/[–〜～]/g, '-')
		.replace(/(\d),(?=\d{3})/g, '$1')
		.replace(/(\d+)万/g, (_, n: string) => `${n}0000`);

const numbersIn = (text: string): string[] =>
	normalize(text).match(/\d+(\.\d+)?(-\d+(\.\d+)?)?/g) ?? [];

describe('schema', () => {
	it('accepts a statement, a figure and the optional fields', () => {
		const full = { ...figure, id: 'full', condition: statement.text, reviewedOn: '2026-01-31' };
		expect(parseFacts([statement, full])).toEqual([statement, full]);
	});

	it.each([
		['a figure without a value', { ...figure, value: undefined }],
		['a figure without a unit', { ...figure, unit: undefined }],
		['a missing language', { ...statement, text: { en: 'Sample' } }],
		['an id that is not kebab case', { ...statement, id: 'Sample_Fact' }],
		['an empty usedIn', { ...statement, usedIn: [] }],
		['a review date that is not an ISO date', { ...statement, reviewedOn: '31/01/2026' }],
		['an unknown field', { ...statement, remark: 'x' }]
	])('rejects %s', (_, entry) => {
		expect(() => parseFacts([entry])).toThrow();
	});

	it('rejects a repeated id', () => {
		expect(() => parseFacts([statement, figure])).toThrow('Duplicate fact id: "sample-fact"');
	});
});

describe('facts.json', () => {
	it('has unique ids', () => {
		const ids = rawFacts.map(({ id }) => id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it.each(allFacts().map((entry) => [entry.id, entry] as const))(
		'%s: usedIn paths exist',
		(_, entry) => {
			expect(entry.usedIn.filter((path) => !sourceFiles.has(path))).toEqual([]);
		}
	);

	it.each(allFacts().flatMap((entry) => (entry.kind === 'figure' ? [[entry.id, entry]] : [])))(
		'%s: value appears in both texts',
		(_, entry) => {
			const figure = entry as Extract<ReturnType<typeof fact>, { kind: 'figure' }>;
			expect(numbersIn(figure.text.en)).toContain(normalize(figure.value));
			expect(numbersIn(figure.text.ja)).toContain(normalize(figure.value));
		}
	);

	it.each(allFacts().flatMap((entry) => (entry.kind === 'figure' ? [[entry.id, entry]] : [])))(
		'%s: value appears in every usedIn file',
		async (_, entry) => {
			const { usedIn, value } = entry as Extract<ReturnType<typeof fact>, { kind: 'figure' }>;
			const sources = await sourcesOf(usedIn);
			const without = usedIn.filter((_, i) => !numbersIn(sources[i]).includes(normalize(value)));
			expect(without).toEqual([]);
		}
	);

	// Figures too: a short value such as "3" can appear in a file for another reason
	it.each(allFacts().map((entry) => [entry.id, entry] as const))(
		'%s: a usedIn file contains the exact text',
		async (_, { text, usedIn }) => {
			const sources = await sourcesOf(usedIn);
			const found = sources.some((source) => source.includes(text.en) || source.includes(text.ja));
			expect(found).toBe(true);
		}
	);
});

describe('helpers', () => {
	it('returns a fact and its text per language', () => {
		expect(fact('positioning-accuracy')).toMatchObject({ value: '1-3', unit: 'm' });
		expect(factText('trails-availability', 'en')).toBe('Available now');
		expect(factText('trails-availability', 'ja')).toBe('提供中');
	});

	it('throws on an unknown id', () => {
		expect(() => fact('no-such-fact')).toThrow('Unknown fact id: "no-such-fact"');
		expect(() => factText('no-such-fact', 'en')).toThrow('Unknown fact id');
	});
});
