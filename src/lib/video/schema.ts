import { z } from 'zod';

// No import of the data or of SvelteKit here: `scripts/subtitles.mjs` runs this file in Node.

const SOURCES = {
	/** The video id */
	youtube: /^[\w-]{11}$/,
	/** A file under `static/` */
	file: /^\/videos\/[\w.-]+\.(mp4|webm)$/
};

// Built inside a function so that the browser bundle can drop it, and zod with it.
const videosSchema = () => {
	const perLanguage = (text: z.ZodString) => z.strictObject({ en: text, ja: text });
	const text = perLanguage(z.string().min(1));
	return z
		.array(
			z
				.strictObject({
					id: z.string().regex(/^[a-z0-9-]+$/),
					title: text,
					/** One or two sentences, for search engines */
					description: text,
					provider: z.enum(['youtube', 'file']),
					source: z.string(),
					/** Seconds */
					duration: z.int().positive(),
					recordedOn: z.iso.date(),
					/** Day the video goes online. Without it the entry is a draft and is not shown. */
					publishedOn: z.iso.date().optional(),
					/** Under `static/` */
					poster: z.string().regex(/^\/images\/[\w/-]+\.(webp|png|jpg)$/),
					/** In `src/lib/video/transcripts/` */
					transcripts: perLanguage(z.string().regex(/^[\w-]+\.(en|ja)\.txt$/)),
					/** Under `static/`, written by `pnpm run subtitles` */
					subtitles: perLanguage(z.string().regex(/^\/videos\/[\w-]+\.(en|ja)\.vtt$/))
				})
				.refine(({ provider, source }) => SOURCES[provider].test(source), 'Wrong source')
		)
		.refine((list) => new Set(list.map(({ id }) => id)).size === list.length, 'Duplicate id');
};

export type Video = z.infer<ReturnType<typeof videosSchema>>[number];

/** Throws when the data does not match the schema. */
export const parseVideos = (data: unknown): Video[] => videosSchema().parse(data);
