/**
 * Writes the WebVTT files of a video from its transcripts, and checks them.
 *
 *   pnpm run subtitles <video id>
 *
 * The files are named in src/lib/video/videos.json. Logic: src/lib/video/subtitles.ts.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseVideos } from '../src/lib/video/schema.ts';
import { transcriptToVtt } from '../src/lib/video/subtitles.ts';

const id = process.argv[2];
const list = parseVideos(JSON.parse(readFileSync('src/lib/video/videos.json', 'utf8')));
const video = list.find((entry) => entry.id === id);
if (!video) throw new Error(`No video "${id ?? ''}" in the list: pnpm run subtitles <video id>`);

mkdirSync('static/videos', { recursive: true });
for (const lang of /** @type {const} */ (['en', 'ja'])) {
	const transcript = `src/lib/video/transcripts/${video.transcripts[lang]}`;
	const target = `static${video.subtitles[lang]}`;
	// Printed first, so that an error below it is about this file
	console.log(`${transcript} → ${target}`);
	writeFileSync(target, transcriptToVtt(readFileSync(transcript, 'utf8'), video.duration));
}
