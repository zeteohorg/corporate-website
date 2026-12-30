import { describe, expect, it, vi } from 'vitest';
import type { Page } from '../pages/registry';
import { breadcrumbs, organization, webPage, webSite } from './jsonld';

// The real module reads `$env/static/public`, which only exists inside SvelteKit.
vi.mock('../origin', () => ({ SITE_ORIGIN: 'https://example.com' }));

const list: Page[] = [
	{ id: 'home', path: '/', langs: ['en', 'ja'], label: { en: 'Home', ja: 'ホーム' } },
	{ id: 'both', path: '/group/both/', langs: ['en', 'ja'], label: { en: 'Both', ja: '両方' } },
	{ id: 'ja-only', path: '/ja-only/', langs: ['ja'], label: { en: 'Japanese', ja: '日本語' } }
];

describe('organization', () => {
	it('describes the company', () => {
		expect(organization()).toEqual({
			'@context': 'https://schema.org',
			'@type': 'Organization',
			name: 'Zeteoh, Inc.',
			alternateName: ['zeteoh', 'zeteoh株式会社'],
			url: 'https://example.com',
			logo: 'https://example.com/images/kana-logo-bl.png',
			sameAs: ['https://x.com/zeteoh_ai', 'https://jp.linkedin.com/company/zeteoh']
		});
	});
});

describe('webSite', () => {
	it.each(['en', 'ja'] as const)('points to the %s home page', (lang) => {
		expect(webSite(lang)).toEqual({
			'@context': 'https://schema.org',
			'@type': 'WebSite',
			name: 'Zeteoh',
			url: `https://example.com/${lang}/`,
			inLanguage: lang
		});
	});
});

describe('webPage', () => {
	it('uses the registry label and links to the site', () => {
		expect(webPage('/group/both/', 'ja', list)).toEqual({
			'@context': 'https://schema.org',
			'@type': 'WebPage',
			name: '両方',
			url: 'https://example.com/ja/group/both/',
			inLanguage: 'ja',
			isPartOf: {
				'@type': 'WebSite',
				name: 'Zeteoh',
				url: 'https://example.com/ja/',
				inLanguage: 'ja'
			}
		});
	});

	it('covers the home page', () => {
		expect(webPage('/', 'en', list)).toMatchObject({
			name: 'Home',
			url: 'https://example.com/en/'
		});
	});

	it('adds the trailing slash when the path has none', () => {
		expect(webPage('/group/both', 'en', list)?.url).toBe('https://example.com/en/group/both/');
	});

	it('is empty for an unknown path or a missing language', () => {
		expect(webPage('/blog/some-post/', 'en', list)).toBeUndefined();
		expect(webPage('/ja-only/', 'en', list)).toBeUndefined();
	});
});

describe('breadcrumbs', () => {
	it('lists home, then the page', () => {
		expect(breadcrumbs('/group/both/', 'ja', list)).toEqual({
			'@context': 'https://schema.org',
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: 'ホーム', item: 'https://example.com/ja/' },
				{
					'@type': 'ListItem',
					position: 2,
					name: '両方',
					item: 'https://example.com/ja/group/both/'
				}
			]
		});
	});

	it('puts an index page between home and the pages below it', () => {
		const steps = breadcrumbs('/guides/beacon-upkeep/', 'ja')?.itemListElement;
		expect(steps?.map(({ position, item }) => [position, item])).toEqual([
			[1, 'https://example.com/ja/'],
			[2, 'https://example.com/ja/guides/'],
			[3, 'https://example.com/ja/guides/beacon-upkeep/']
		]);
	});

	it.each(['/', ''])('is empty for the home page (%j)', (path) => {
		expect(breadcrumbs(path, 'en', list)).toBeUndefined();
	});

	it('is empty for an unknown path or a missing language', () => {
		expect(breadcrumbs('/blog/some-post/', 'en', list)).toBeUndefined();
		expect(breadcrumbs('/ja-only/', 'en', list)).toBeUndefined();
	});

	it('reads the site registry by default', () => {
		expect(breadcrumbs('/industries/factory/', 'ja')?.itemListElement[1]).toMatchObject({
			name: '工場',
			item: 'https://example.com/ja/industries/factory/'
		});
	});
});
