import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

/** The page exists in Japanese only; pages.json keeps the English address out of the build. */
export const load: PageLoad = ({ params }) => {
	if (params.lang !== 'ja') error(404, 'Not found');
};
