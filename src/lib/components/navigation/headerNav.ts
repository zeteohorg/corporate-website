import type { NavGroup } from '$lib/pages/registry';

type NavItem = NavGroup['items'][number];

/**
 * Sorts the registry menu groups into what the desktop header shows: the places
 * go in one menu; the first two resources (blog, news) and the first company
 * page are links in the bar, which has no room for more at 1024px. The other
 * groups are left out: legal pages belong in the footer, and the products menu
 * links to sections of the home page.
 */
export function headerNav(groups: NavGroup[]): { places: NavItem[]; links: NavItem[] } {
	const items = (name: NavGroup['group']) =>
		groups.find(({ group }) => group === name)?.items ?? [];
	return {
		places: items('places'),
		links: [...items('resources').slice(0, 2), ...items('company').slice(0, 1)]
	};
}
