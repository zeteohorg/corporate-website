import { getStore } from '@netlify/blobs';
import { checkSpam, reportFailure } from '../src/lib/server/spam-count';

// The project has no Node type definitions
declare const process: { env: Record<string, string | undefined> };

// Every day at 00:00 UTC (09:00 in Japan), on the published deploy only:
// https://docs.netlify.com/build/functions/scheduled-functions/
export const config = { schedule: '@daily' };

export default async (): Promise<void> => {
	const {
		SITE_ID: siteId, // set by Netlify
		NETLIFY_API_TOKEN: apiToken,
		MATRIX_HOMESERVER_URL: homeserverUrl,
		MATRIX_ACCESS_TOKEN: accessToken,
		MATRIX_ROOM_ID: roomId
	} = process.env;
	if (!siteId || !apiToken || !homeserverUrl || !accessToken || !roomId) {
		console.log('Spam count: not configured, nothing checked');
		return;
	}

	const matrix = { homeserverUrl, accessToken, roomId };
	const messageOf = (error: unknown) => (error instanceof Error ? error.message : 'unknown');
	try {
		const count = await checkSpam({
			siteId,
			apiToken,
			formName: 'contact-form',
			store: getStore('spam-count'),
			matrix
		});
		console.log(`Spam count: ${count} new`);
	} catch (error) {
		// checkSpam's messages hold neither a token nor any part of a submission
		console.error('Spam count: failed:', messageOf(error));
		try {
			await reportFailure(error, { matrix });
		} catch (noticeError) {
			console.error('Spam count: failure notice not sent:', messageOf(noticeError));
		}
	}
};
