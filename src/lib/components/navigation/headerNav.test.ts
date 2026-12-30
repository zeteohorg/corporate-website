import { describe, expect, it } from 'vitest';
import { navGroups, type NavGroup } from '../../pages/registry';
import { headerNav } from './headerNav';

const group = (name: NavGroup['group'], ...ids: string[]): NavGroup => ({
	group: name,
	items: ids.map((id) => ({ id, label: id, href: `/en/${id}/` }))
});
const ids = (items: Array<{ id: string }>) => items.map(({ id }) => id);

describe('headerNav', () => {
	it('puts places in the menu, two resources and the first company page in the bar', () => {
		const nav = headerNav([
			group('places', 'a', 'b'),
			group('products', 'c'),
			group('resources', 'd', 'e', 'not-shown'),
			group('company', 'f', 'not-shown'),
			group('legal', 'g')
		]);
		expect(ids(nav.places)).toEqual(['a', 'b']);
		expect(ids(nav.links)).toEqual(['d', 'e', 'f']);
	});

	it('accepts missing groups', () => {
		expect(headerNav([])).toEqual({ places: [], links: [] });
	});

	it.each(['en', 'ja'] as const)('finds the industry pages in the registry (%s)', (lang) => {
		expect(headerNav(navGroups(lang)).places.map(({ href }) => href)).toEqual([
			`/${lang}/industries/factory/`,
			`/${lang}/industries/construction/`,
			`/${lang}/industries/logistics/`,
			// Japanese only
			...(lang === 'ja' ? ['/ja/industries/buildings/'] : []),
			...(lang === 'ja' ? ['/ja/industries/hospitals/'] : []),
			...(lang === 'ja' ? ['/ja/industries/plants/'] : []),
			...(lang === 'ja' ? ['/ja/industries/tunnels/'] : [])
		]);
	});
});
