import { describe, expect, it } from 'vitest';
import { buildFeed, escapeXml, postsFromModules, type FeedChannel, type FeedPost } from './feed';

const channel: FeedChannel = {
	origin: 'https://example.com',
	lang: 'ja',
	section: 'news',
	title: 'ニュース | Example',
	description: 'ニュース一覧'
};

const post = (overrides: Partial<FeedPost> = {}): FeedPost => ({
	slug: '2026-01-02',
	title: 'Title',
	description: 'Description',
	date: '2026-01-02',
	...overrides
});

const raw = (frontmatter: string, body = 'Body text.') => `---\n${frontmatter}\n---\n\n${body}`;

describe('escapeXml', () => {
	it('escapes markup characters once and keeps Japanese text', () => {
		expect(escapeXml(`<a> & "b" 'c' &amp; 日本語`)).toBe(
			'&lt;a&gt; &amp; &quot;b&quot; &apos;c&apos; &amp;amp; 日本語'
		);
	});

	it('drops control characters that XML 1.0 forbids', () => {
		expect(escapeXml('a\u0000b\u000bc\td\ne')).toBe('abc\td\ne');
	});
});

describe('postsFromModules', () => {
	it('keeps published posts of the requested section and language, newest first', () => {
		const posts = postsFromModules(
			{
				'/src/content/news/ja/2025-01-01.mdx': raw(
					'title: Old\ndate: 2025-01-01\npublished: true\ndescription: Given'
				),
				'/src/content/news/ja/2026-01-01.mdx': raw(
					"title: New\ndate: '2026-01-01'\npublished: true"
				),
				'/src/content/news/ja/2026-02-01.mdx': raw(
					'title: Draft\ndate: 2026-02-01\npublished: false'
				),
				'/src/content/news/en/2026-03-01.mdx': raw(
					'title: English\ndate: 2026-03-01\npublished: true'
				),
				'/src/content/blog/ja/2026-04-01.mdx': raw(
					'title: Blog\ndate: 2026-04-01\npublished: true'
				),
				'/src/content/news/ja/broken.mdx': 'no front matter'
			},
			'news',
			'ja'
		);

		expect(posts).toEqual([
			{ slug: '2026-01-01', title: 'New', description: 'Body text.', date: '2026-01-01' },
			{ slug: '2025-01-01', title: 'Old', description: 'Given', date: '2025-01-01' }
		]);
	});

	it('leaves scripts and imports out of the excerpt', () => {
		const [result] = postsFromModules(
			{
				'/src/content/blog/en/a.mdx': raw(
					'title: A\ndate: 2026-01-01\npublished: true',
					"<script>\nlet x = 1;\n</script>\nimport A from 'a';\n\nReal text."
				)
			},
			'blog',
			'en'
		);
		expect(result.description).toBe('Real text.');
	});
});

describe('buildFeed', () => {
	it('describes the channel', () => {
		const xml = buildFeed(channel, [post()]);
		expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"')).toBe(true);
		expect(xml).toContain('<title>ニュース | Example</title>');
		expect(xml).toContain('<link>https://example.com/ja/news/</link>');
		expect(xml).toContain('<description>ニュース一覧</description>');
		expect(xml).toContain('<language>ja</language>');
		expect(xml).toContain(
			'<atom:link href="https://example.com/ja/news/rss.xml" rel="self" type="application/rss+xml" />'
		);
	});

	it('writes each item with matching link and guid, and an RFC 822 date', () => {
		const xml = buildFeed(channel, [post({ title: 'A & B', description: '<b>' })]);
		const url = 'https://example.com/ja/news/2026-01-02/';
		expect(xml).toContain('<title>A &amp; B</title>');
		expect(xml).toContain(`<link>${url}</link>`);
		expect(xml).toContain(`<guid isPermaLink="true">${url}</guid>`);
		expect(xml).toContain('<pubDate>Fri, 02 Jan 2026 00:00:00 GMT</pubDate>');
		expect(xml).toContain('<description>&lt;b&gt;</description>');
	});

	it('sorts newest first, keeps 30 items and dates the build from the newest post', () => {
		const posts = Array.from({ length: 31 }, (_, i) => {
			const date = `2026-01-${String(i + 1).padStart(2, '0')}`;
			return post({ slug: date, date });
		});
		const xml = buildFeed(channel, posts);
		const slugs = [...xml.matchAll(/<guid[^>]*>.*\/([\d-]+)\/<\/guid>/g)].map((m) => m[1]);
		expect(slugs).toHaveLength(30);
		expect(slugs[0]).toBe('2026-01-31');
		expect(slugs.at(-1)).toBe('2026-01-02');
		expect(xml).toContain('<lastBuildDate>Sat, 31 Jan 2026 00:00:00 GMT</lastBuildDate>');
	});

	it('omits lastBuildDate when there are no posts', () => {
		const xml = buildFeed(channel, []);
		expect(xml).not.toContain('lastBuildDate');
		expect(xml).not.toContain('<item>');
	});
});
