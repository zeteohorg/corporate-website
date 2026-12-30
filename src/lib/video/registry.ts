// Relative imports: the unit tests run without the `$lib` alias.
import { SITE_ORIGIN } from '../origin';
import type { Language } from '../utils/language';
import { parseVideos, type Video } from './schema';
import { parseTranscript, type Line } from './subtitles';
import videosJson from './videos.json';

/** Demonstration videos. `videos.json` is the list; README.md says how to publish one. */

// Validated in the build, the dev server and the tests; the browser gets the
// same data, so it does not check it again.
export const videos = import.meta.env.SSR ? parseVideos(videosJson) : (videosJson as Video[]);

const transcriptFiles = import.meta.glob<string>('./transcripts/*.txt', {
	eager: true,
	query: '?raw',
	import: 'default'
});

/** The published video with the latest date, if there is one. */
export function latestVideo(list = videos): Video | undefined {
	return list
		.filter(({ publishedOn }) => publishedOn)
		.sort((a, b) => b.publishedOn!.localeCompare(a.publishedOn!))
		.at(0);
}

/** Throws when the file is missing or wrong, which stops the build. */
export function transcriptOf(video: Video, lang: Language, files = transcriptFiles): Line[] {
	const name = video.transcripts[lang];
	const source = files[`./transcripts/${name}`];
	if (source === undefined) throw new Error(`Video ${video.id}: no transcript ${name}`);
	return parseTranscript(source);
}

/** Address of the player without cookies. */
export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`;

/** The same, started by a click, with subtitles in the language of the page. */
export const youtubePlayer = (id: string, lang: Language) =>
	`${youtubeEmbed(id)}?autoplay=1&hl=${lang}&cc_load_policy=1&cc_lang_pref=${lang}`;

/** schema.org data of a published video. */
export function videoObject(video: Video, lang: Language, transcript: Line[]) {
	return {
		'@context': 'https://schema.org',
		'@type': 'VideoObject',
		name: video.title[lang],
		description: video.description[lang],
		uploadDate: `${video.publishedOn}T00:00:00+09:00`,
		duration: `PT${Math.floor(video.duration / 60)}M${video.duration % 60}S`,
		thumbnailUrl: SITE_ORIGIN + video.poster,
		...(video.provider === 'youtube'
			? { embedUrl: youtubeEmbed(video.source) }
			: { contentUrl: SITE_ORIGIN + video.source }),
		transcript: transcript.map(({ text }) => text).join(lang === 'ja' ? '' : ' ')
	};
}
