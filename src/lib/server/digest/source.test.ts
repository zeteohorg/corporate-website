import { expect, it } from 'vitest';
import { looksPersonal } from './source';

it.each([
	'/ja/news/2026-06-09/',
	'https://example.com/en/blog/2026-06-09-2/',
	'/en/news/2026-12-31/?from=2026-01-01',
	'uwb 2026',
	'visit:source'
])('keeps %s', (text) => {
	expect(looksPersonal(text)).toBe(false);
});

it.each([
	'me@example.com',
	'/en/?email=me%40example.com',
	'090-1234-5678',
	'call 03 1234 5678',
	'+81 90 1234 5678',
	'20261234',
	'2026-13-09',
	'2026-06-091',
	'03-2026-06-09',
	'/ja/news/2026-06-09/?tel=09012345678',
	'/ja/news/2026-06-09-09012345678/'
])('drops %s', (text) => {
	expect(looksPersonal(text)).toBe(true);
});
