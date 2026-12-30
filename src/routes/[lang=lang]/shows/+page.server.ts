import { loadShows } from '$lib/shows';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => ({
	shows: loadShows(params.lang === 'ja' ? 'ja' : 'en'),
	builtAt: Date.now()
});
