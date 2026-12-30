import { describe, expect, it } from 'vitest';
import {
	alternatesFor,
	navGroups,
	pageByPath,
	pages,
	pagesFor,
	parsePages,
	prerenderEntries,
	type Page
} from './registry';

const both: Page = {
	id: 'both',
	path: '/both/',
	langs: ['en', 'ja'],
	label: { en: 'Both', ja: '両方' },
	nav: { group: 'company', order: 2 }
};
const jaOnly: Page = {
	id: 'ja-only',
	path: '/group/ja-only/',
	langs: ['ja'],
	label: { en: 'Japanese only', ja: '日本語のみ' },
	nav: { group: 'company', order: 1 }
};
const list = [both, jaOnly];

describe('parsePages', () => {
	it('accepts valid pages', () => {
		expect(parsePages(list)).toEqual(list);
	});

	it.each([
		['a path without trailing slash', [{ ...both, path: '/both' }]],
		['a path without leading slash', [{ ...both, path: 'both/' }]],
		['an unknown language', [{ ...both, langs: ['fr'] }]],
		['no language', [{ ...both, langs: [] }]],
		['a repeated language', [{ ...both, langs: ['ja', 'ja'] }]],
		['a missing label', [{ ...both, label: { en: 'Both' } }]],
		['an unknown menu group', [{ ...both, nav: { group: 'other', order: 1 } }]],
		['a misspelled field', [{ ...both, siteMap: false }]],
		['a repeated id', [both, { ...jaOnly, id: 'both' }]],
		['a repeated path', [both, { ...jaOnly, path: '/both/' }]]
	])('rejects %s', (_, data) => {
		expect(() => parsePages(data)).toThrow();
	});
});

describe('pages.json', () => {
	it('has one entry per static route', () => {
		const routes = Object.keys(import.meta.glob('/src/routes/**/+page.svelte'))
			.filter((file) => file.startsWith('/src/routes/[lang=lang]/') && !file.includes('[slug]'))
			.map((file) => file.slice('/src/routes/[lang=lang]'.length, -'+page.svelte'.length));

		expect(routes).toContain('/');
		expect(pages.map((page) => page.path).sort()).toEqual(routes.sort());
	});

	it('keeps the guides in a Japanese menu group of their own, without the index page', () => {
		const groups = navGroups('ja');
		expect(groups.map(({ group }) => group).slice(0, 2)).toEqual(['places', 'guides']);
		expect(groups[1].items.map(({ id }) => id)).toEqual([
			'beacon-upkeep',
			'after-beacon-trial',
			'positioning-without-gps',
			'what-to-prepare'
		]);
		expect(navGroups('en').map(({ group }) => group)).not.toContain('guides');
	});

	it('gives svelte.config.js the same entries as prerenderEntries()', () => {
		// A glob rather than an import: the type check would otherwise include the config file.
		const { '/svelte.config.js': config } = import.meta.glob<{
			kit: { prerender: { entries: string[] } };
		}>('/svelte.config.js', { eager: true, import: 'default' });
		expect(config.kit.prerender.entries).toEqual(['*', ...prerenderEntries()]);
	});
});

describe('helpers', () => {
	it('lists the pages of a language', () => {
		expect(pagesFor('en', list)).toEqual([both]);
		expect(pagesFor('ja', list)).toEqual(list);
	});

	it('finds a page with or without the trailing slash', () => {
		expect(pageByPath('/both/', list)).toBe(both);
		expect(pageByPath('/both', list)).toBe(both);
		expect(pageByPath('/unknown/', list)).toBeUndefined();
		expect(pageByPath('')?.id).toBe('home');
	});

	it('points x-default at English when the page has both languages', () => {
		expect(alternatesFor('/both/', list)).toEqual([
			{ hreflang: 'en', path: '/en/both/' },
			{ hreflang: 'ja', path: '/ja/both/' },
			{ hreflang: 'x-default', path: '/en/both/' }
		]);
	});

	it('gives a one-language page no alternate in the other language', () => {
		expect(alternatesFor('/group/ja-only/', list)).toEqual([
			{ hreflang: 'ja', path: '/ja/group/ja-only/' },
			{ hreflang: 'x-default', path: '/ja/group/ja-only/' }
		]);
		expect(alternatesFor('/unknown/', list)).toEqual([]);
	});

	it('groups and orders menu items, without empty groups', () => {
		expect(navGroups('ja', list)).toEqual([
			{
				group: 'company',
				items: [
					{ id: 'ja-only', label: '日本語のみ', href: '/ja/group/ja-only/' },
					{ id: 'both', label: '両方', href: '/ja/both/' }
				]
			}
		]);
		expect(navGroups('en', list)[0].items.map((item) => item.id)).toEqual(['both']);
		expect(navGroups('en', [jaOnly])).toEqual([]);
	});

	it('prerenders a page only in its languages', () => {
		expect(prerenderEntries(list)).toEqual(['/en/both/', '/ja/both/', '/ja/group/ja-only/']);
	});
});
