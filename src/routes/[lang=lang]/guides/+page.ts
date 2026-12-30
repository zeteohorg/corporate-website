import { error } from '@sveltejs/kit';
import type { GuideContent } from '../../../lib/components/guide/types';
import { navGroups, type NavGroup } from '../../../lib/pages/registry';
import type { PageLoad } from './$types';

const contents = Object.values(
	import.meta.glob<GuideContent>('./*/copy.ts', { eager: true, import: 'ja' })
);

/**
 * Title and direct answer of each menu item, read from the guide's own copy. Throws when a
 * guide has none, which fails the build because the page is prerendered.
 */
export function _guideEntries(items: NavGroup['items'], guides: GuideContent[] = contents) {
	return items.map(({ id, href }) => {
		const guide = guides.find(({ pageId }) => pageId === id);
		if (!guide) throw new Error(`No guide copy with pageId "${id}"`);
		return { id, href, title: guide.title, answer: guide.answer };
	});
}

/** The page exists in Japanese only; pages.json keeps the English address out of the build. */
export const load: PageLoad = ({ params }) => {
	if (params.lang !== 'ja') error(404, 'Not found');
	const group = navGroups('ja').find(({ group }) => group === 'guides');
	return { guides: _guideEntries(group?.items ?? []) };
};
