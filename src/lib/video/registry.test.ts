import { describe, expect, it, vi } from 'vitest';
import { latestVideo, transcriptOf, videoObject, videos } from './registry';
import { parseVideos, type Video } from './schema';
import { toCues, toVtt } from './subtitles';

// The real module reads `$env/static/public`, which only exists inside SvelteKit.
vi.mock('../origin', () => ({ SITE_ORIGIN: 'https://example.com' }));

const video: Video = {
	id: 'walk',
	provider: 'file',
	source: '/videos/walk.mp4',
	title: { en: 'Walk', ja: '歩行' },
	description: { en: 'A walk.', ja: '歩行の動画。' },
	duration: 125,
	recordedOn: '2026-01-10',
	publishedOn: '2026-02-01',
	poster: '/images/video/walk.webp',
	subtitles: { en: '/videos/walk.en.vtt', ja: '/videos/walk.ja.vtt' },
	transcripts: { en: 'walk.en.txt', ja: 'walk.ja.txt' }
};
const draft: Video = { ...video, id: 'draft', publishedOn: undefined };
const youtube: Video = { ...video, id: 'online', provider: 'youtube', source: 'abcdefghijk' };
const files = { './transcripts/walk.en.txt': '00:00 Start.\n00:05 Second floor.' };

describe('parseVideos', () => {
	it('accepts valid entries', () => {
		expect(parseVideos([video, draft, youtube])).toEqual([video, draft, youtube]);
	});

	it.each([
		['a file path for YouTube', [{ ...video, provider: 'youtube' }]],
		['a video file on another host', [{ ...video, source: 'https://example.com/a.mp4' }]],
		['a missing translation', [{ ...video, title: { en: 'Walk' } }]],
		['a wrong date', [{ ...video, recordedOn: '2026-02-30' }]],
		['an unknown field', [{ ...video, extra: true }]],
		['a repeated id', [video, video]]
	])('refuses %s', (_, data) => {
		expect(() => parseVideos(data)).toThrow();
	});
});

it('picks the published video with the latest date', () => {
	const older = { ...video, id: 'older', publishedOn: '2025-02-01' };
	expect(latestVideo([older, draft, video])).toBe(video);
	expect(latestVideo([draft])).toBeUndefined();
});

it('stops on a missing transcript', () => {
	expect(() => transcriptOf(video, 'ja', files)).toThrow('walk.ja.txt');
});

it('describes a video for search engines', () => {
	const transcript = transcriptOf(video, 'en', files);
	expect(videoObject(video, 'en', transcript)).toEqual({
		'@context': 'https://schema.org',
		'@type': 'VideoObject',
		name: 'Walk',
		description: 'A walk.',
		uploadDate: '2026-02-01T00:00:00+09:00',
		duration: 'PT2M5S',
		thumbnailUrl: 'https://example.com/images/video/walk.webp',
		contentUrl: 'https://example.com/videos/walk.mp4',
		transcript: 'Start. Second floor.'
	});
	const embedUrl = 'https://www.youtube-nocookie.com/embed/abcdefghijk';
	expect(videoObject(youtube, 'en', transcript)).toMatchObject({ embedUrl });
});

it('has every file of the published videos, with subtitles that match the transcripts', () => {
	const assets = Object.keys(import.meta.glob('/static/{images,videos}/**'));
	const written = import.meta.glob('/static/videos/*.vtt', {
		eager: true,
		query: '?raw',
		import: 'default'
	});
	for (const entry of videos.filter(({ publishedOn }) => publishedOn)) {
		expect(assets).toContain(`/static${entry.poster}`);
		if (entry.provider === 'file') expect(assets).toContain(`/static${entry.source}`);
		for (const lang of ['en', 'ja'] as const) {
			const cues = toCues(transcriptOf(entry, lang), entry.duration);
			expect(written[`/static${entry.subtitles[lang]}`], lang).toBe(toVtt(cues));
		}
	}
});
