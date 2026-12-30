import * as YAML from 'yaml';
import { excerptFromMarkdown } from './utils/excerpt';

export type FeedSection = 'news' | 'blog';

export type FeedPost = { slug: string; title: string; description: string; date: string };

export type FeedChannel = {
	/** Site origin with scheme and no trailing slash. */
	origin: string;
	lang: string;
	section: FeedSection;
	title: string;
	description: string;
};

const MAX_ITEMS = 30;

const XML_ENTITIES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&apos;'
};

export function escapeXml(text: string): string {
	return (
		text
			// Control characters are not allowed in XML 1.0, even escaped.
			// eslint-disable-next-line no-control-regex
			.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
			.replace(/[&<>"']/g, (char) => XML_ENTITIES[char])
	);
}

const newestFirst = (a: FeedPost, b: FeedPost) =>
	new Date(b.date).getTime() - new Date(a.date).getTime();

/** Published posts of one section and language, from raw `import.meta.glob` modules. */
export function postsFromModules(
	modules: Record<string, unknown>,
	section: FeedSection,
	lang: string
): FeedPost[] {
	const posts: FeedPost[] = [];

	for (const [path, raw] of Object.entries(modules)) {
		if (!path.includes(`/${section}/${lang}/`)) continue;

		const [, frontmatter, body] = (raw as string).match(/---\n([\s\S]*?)\n---\n?([\s\S]*)/) || [];
		if (!frontmatter) continue;

		const meta = YAML.parse(frontmatter);
		if (meta.published !== true) continue;

		// Same slug and description rules as the post pages.
		const slug = path
			.split('/')
			.pop()!
			.replace(/\.(md|mdx)$/, '')
			.replace(/\./g, '');
		const markdown = body
			.replace(/<script[\s\S]*?<\/script>/g, '')
			.replace(/^import.*$/gm, '')
			.trim();

		posts.push({
			slug,
			title: meta.title || slug,
			description: meta.description || excerptFromMarkdown(markdown, lang),
			date: meta.date
		});
	}

	return posts.sort(newestFirst);
}

/** RSS 2.0 document. Depends only on its arguments, so builds are reproducible. */
export function buildFeed(channel: FeedChannel, posts: FeedPost[]): string {
	const listUrl = `${channel.origin}/${channel.lang}/${channel.section}/`;
	const items = [...posts].sort(newestFirst).slice(0, MAX_ITEMS);
	const rfc822 = (date: string) => new Date(date).toUTCString();

	const lines = [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
		'<channel>',
		`<title>${escapeXml(channel.title)}</title>`,
		`<link>${escapeXml(listUrl)}</link>`,
		`<description>${escapeXml(channel.description)}</description>`,
		`<language>${escapeXml(channel.lang)}</language>`
	];
	if (items.length > 0) lines.push(`<lastBuildDate>${rfc822(items[0].date)}</lastBuildDate>`);
	lines.push(
		`<atom:link href="${escapeXml(`${listUrl}rss.xml`)}" rel="self" type="application/rss+xml" />`
	);

	for (const item of items) {
		const url = escapeXml(`${listUrl}${item.slug}/`);
		lines.push(
			'<item>',
			`<title>${escapeXml(item.title)}</title>`,
			`<link>${url}</link>`,
			`<guid isPermaLink="true">${url}</guid>`,
			`<pubDate>${rfc822(item.date)}</pubDate>`,
			`<description>${escapeXml(item.description)}</description>`,
			'</item>'
		);
	}

	lines.push('</channel>', '</rss>', '');
	return lines.join('\n');
}
