import { describe, expect, it } from 'vitest';
import { checkVtt, parseTranscript, transcriptToVtt } from './subtitles';

describe('transcriptToVtt', () => {
	it('writes one cue per line, up to the next cue or the end of the video', () => {
		expect(transcriptToVtt('00:00 We start here.\r\n\r\n00:04 二階です。\n', 9)).toBe(
			'WEBVTT\n\n' +
				'00:00:00.000 --> 00:00:04.000\nWe start here.\n\n' +
				'00:00:04.000 --> 00:00:09.000\n二階です。\n'
		);
	});

	it('takes a cue off the screen during a long silence, also after an hour', () => {
		expect(transcriptToVtt('61:05 A\n62:00 B', 3725)).toContain('01:01:05.000 --> 01:01:15.000');
	});

	it('escapes the characters WebVTT reserves', () => {
		expect(transcriptToVtt('00:00 a --> b & <c>', 5)).toContain('a --&gt; b &amp; &lt;c&gt;');
	});

	it('refuses a cue after the end of the video', () => {
		expect(() => transcriptToVtt('00:00 A\n00:20 B', 15)).toThrow('Cue 2: ends before it starts');
	});
});

describe('parseTranscript', () => {
	it.each([
		['a line without time mark', '00:00 A\nB', 'Line 2'],
		['a time mark without text', '00:00 A\n00:05 ', 'Line 2'],
		['more than 59 seconds', '00:75 A', 'Line 1'],
		['marks out of order', '00:05 A\n00:03 B', 'Line 2: 00:03'],
		['the same mark twice', '00:05 A\n00:05 B', 'Line 2: 00:05'],
		['an empty file', '\n', 'empty']
	])('refuses %s', (_, source, message) => {
		expect(() => parseTranscript(source)).toThrow(message);
	});
});

describe('checkVtt', () => {
	const cue = (start: string, end: string, text = 'A') =>
		`00:00:${start}.000 --> 00:00:${end}.000\n${text}`;
	const file = (...cues: string[]) => ['WEBVTT', ...cues].join('\n\n');

	it.each([
		['a good file', file(cue('00', '05'), cue('05', '09')), []],
		['an overlap', file(cue('00', '05'), cue('04', '09')), ['Cue 2: overlaps the cue before it']],
		['a wrong order', file(cue('05', '09'), cue('00', '04')), ['Cue 2: out of order']],
		['an empty cue', file(cue('00', '05', '')), ['Cue 1: no text']],
		['a wrong timing line', file('0:00 A'), ['Cue 1: wrong timing line "0:00 A"']],
		['no cue', file(), ['The file has no cue']],
		['no header', cue('00', '05'), ['The file does not start with WEBVTT', 'The file has no cue']]
	])('reports on %s', (_, vtt, problems) => {
		expect(checkVtt(vtt)).toEqual(problems);
	});
});
