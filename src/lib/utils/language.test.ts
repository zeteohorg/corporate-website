import { describe, expect, it } from 'vitest';
import redirects from '../../../_redirects?raw';
import { chooseLanguage, otherLanguagePath } from './language';

describe('chooseLanguage', () => {
	it.each([
		{ languages: ['en'], expected: 'en' },
		{ languages: ['en-US', 'ja'], expected: 'en' },
		{ languages: ['EN-gb'], expected: 'en' },
		{ languages: ['ja-JP', 'en'], expected: 'ja' },
		{ languages: ['fr-FR', 'en'], expected: 'ja' },
		{ languages: ['eng'], expected: 'ja' },
		{ languages: [''], expected: 'ja' },
		{ languages: [], expected: 'ja' }
	])('$languages → $expected', ({ languages, expected }) => {
		expect(chooseLanguage(languages)).toBe(expected);
	});

	it('prefers a valid stored choice over the browser languages', () => {
		expect(chooseLanguage(['ja'], 'en')).toBe('en');
		expect(chooseLanguage(['en'], 'ja')).toBe('ja');
	});

	it('ignores an unknown stored choice', () => {
		expect(chooseLanguage(['en'], 'fr')).toBe('en');
		expect(chooseLanguage(['ja'], null)).toBe('ja');
	});
});

describe('otherLanguagePath', () => {
	it.each([
		['/ja/company/', 'ja', '/en/company/'],
		['/en/', 'en', '/ja/'],
		['/ja/approval-pack/', 'ja', '/en/']
	])('%s → %s', (path, lang, expected) => {
		expect(otherLanguagePath(path, lang)).toBe(expected);
	});

	it('sends a post without translation to the list', () => {
		expect(otherLanguagePath('/ja/news/a-post/', 'ja', null)).toBe('/en/news/');
	});
});

describe('_redirects', () => {
	const rules = redirects
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line && !line.startsWith('#'))
		.map((line) => line.split(/\s+/));

	it('sends English to /en/ first, then everyone else to /ja/, both forced', () => {
		expect(rules.filter(([from]) => from === '/')).toEqual([
			['/', '/en/', '302!', 'Language=en'],
			['/', '/ja/', '302!']
		]);
	});

	it('keeps the other rules', () => {
		expect(rules).toContainEqual(['/.well-known/matrix/*', '/.well-known/matrix/:splat', '200!']);
		expect(rules).toContainEqual(['/press', '/en/press/', '301']);
	});
});
