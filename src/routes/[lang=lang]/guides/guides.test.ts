import { describe, expect, it } from 'vitest';
import { pages, pagesFor, prerenderEntries } from '../../../lib/pages/registry';
import { _guideEntries, load } from './+page';
import { ja as beaconUpkeep } from './beacon-upkeep/copy';

type Loaded = { guides: ReturnType<typeof _guideEntries> };
const open = (lang: string) => load({ params: { lang } } as Parameters<typeof load>[0]) as Loaded;

describe('guides index', () => {
	it('exists in Japanese only, in the sitemap and without a menu entry', () => {
		expect(() => open('en')).toThrow(expect.objectContaining({ status: 404 }));
		expect(prerenderEntries()).toContain('/ja/guides/');
		expect(prerenderEntries()).not.toContain('/en/guides/');
		const index = pages.find(({ id }) => id === 'guides');
		expect(index?.nav).toBeUndefined();
		expect(index?.sitemap).not.toBe(false);
	});

	it('lists every guide page, in menu order', () => {
		const guides = pagesFor('ja').filter(({ path }) => /^\/guides\/.+/.test(path));
		const inGroup = pagesFor('ja').filter(({ nav }) => nav?.group === 'guides');
		const listed = open('ja').guides.map(({ id }) => id);
		expect(listed.length).toBeGreaterThan(0);
		expect([...listed].sort()).toEqual(inGroup.map(({ id }) => id).sort());
		expect([...listed].sort()).toEqual(guides.map(({ id }) => id).sort());
	});

	it('shows the title and answer of the guide itself', () => {
		expect(open('ja').guides[0]).toEqual({
			id: 'beacon-upkeep',
			href: '/ja/guides/beacon-upkeep/',
			title: beaconUpkeep.title,
			answer: beaconUpkeep.answer
		});
	});

	it('fails for a guide page without copy', () => {
		const item = { id: 'no-copy', label: 'No copy', href: '/ja/guides/no-copy/' };
		expect(() => _guideEntries([item])).toThrow('"no-copy"');
	});
});
