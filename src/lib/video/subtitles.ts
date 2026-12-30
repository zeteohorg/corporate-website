/**
 * Transcripts and subtitles. A transcript is a text file with one cue per line, `mm:ss text`;
 * the page shows it as it is, and `scripts/subtitles.mjs` turns it into WebVTT.
 */

/** Times in seconds from the start of the video. */
export type Line = { start: number; text: string };
export type Cue = Line & { end: number };

/** A cue leaves the screen after this time, even when nothing is said next. */
const MAX_CUE_SECONDS = 10;

const pad = (value: number) => String(value).padStart(2, '0');

/** 65 → "01:05" */
export const formatTime = (seconds: number) =>
	`${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;

/** Empty lines are skipped. Throws on a line without time mark or text, and on marks out of order. */
export function parseTranscript(source: string): Line[] {
	const lines: Line[] = [];
	for (const [index, raw] of source
		.replace(/^\uFEFF/, '')
		.split(/\r?\n/)
		.entries()) {
		if (!raw.trim()) continue;
		const [, minutes, seconds, text] = raw.trim().match(/^(\d{2,}):([0-5]\d)\s+(.+)$/) ?? [];
		if (!text) throw new Error(`Line ${index + 1}: expected "mm:ss text", got "${raw}"`);
		const start = Number(minutes) * 60 + Number(seconds);
		if (start <= (lines.at(-1)?.start ?? -1)) {
			throw new Error(`Line ${index + 1}: ${formatTime(start)} is not after the line before it`);
		}
		lines.push({ start, text });
	}
	if (lines.length === 0) throw new Error('The transcript is empty');
	return lines;
}

/** A cue lasts until the next one, or until the end of the video. */
export function toCues(lines: Line[], duration: number): Cue[] {
	return lines.map((line, index) => ({
		...line,
		end: Math.min(lines[index + 1]?.start ?? duration, line.start + MAX_CUE_SECONDS)
	}));
}

const vttTime = (seconds: number) =>
	`${pad(Math.floor(seconds / 3600))}:${formatTime(seconds % 3600)}.000`;

export function toVtt(cues: Cue[]): string {
	const blocks = cues.map(({ start, end, text }) => {
		const safe = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
		return `${vttTime(start)} --> ${vttTime(end)}\n${safe}\n`;
	});
	return ['WEBVTT\n', ...blocks].join('\n');
}

const TIMING = /^(\d{2,}:\d{2}:\d{2}\.\d{3}) --> (\d{2,}:\d{2}:\d{2}\.\d{3})$/;

const toSeconds = (time: string) =>
	time.split(':').reduce((total, part) => total * 60 + Number(part), 0);

/** Reads a WebVTT file back and lists what is wrong with it; empty when it is fine. */
export function checkVtt(vtt: string): string[] {
	const [header, ...cues] = vtt.trim().split(/\n{2,}/);
	const problems = header === 'WEBVTT' ? [] : ['The file does not start with WEBVTT'];
	if (cues.length === 0) problems.push('The file has no cue');

	let previous = { start: -1, end: 0 };
	for (const [index, cue] of cues.entries()) {
		const report = (problem: string) => problems.push(`Cue ${index + 1}: ${problem}`);
		const [timing, ...text] = cue.split('\n');
		const [start, end] = (timing.match(TIMING) ?? []).slice(1).map(toSeconds);
		if (start === undefined) {
			report(`wrong timing line "${timing}"`);
			continue;
		}
		if (!text.join('').trim()) report('no text');
		if (end <= start) report('ends before it starts');
		if (start <= previous.start) report('out of order');
		else if (start < previous.end) report('overlaps the cue before it');
		previous = { start, end };
	}
	return problems;
}

/** The whole conversion. Throws when the result does not pass the check. */
export function transcriptToVtt(source: string, duration: number): string {
	const vtt = toVtt(toCues(parseTranscript(source), duration));
	const problems = checkVtt(vtt);
	if (problems.length > 0) throw new Error(problems.join('\n'));
	return vtt;
}
