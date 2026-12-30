import { testForm } from '../src/lib/server/form-self-test';

// The project has no Node type definitions
declare const process: { env: Record<string, string | undefined> };

// On the first day of each month at 00:00 UTC (09:00 in Japan), on the published deploy only:
// https://docs.netlify.com/build/functions/scheduled-functions/
export const config = { schedule: '@monthly' };

// Says nothing in the room on success: submission-created.ts then posts a notice starting "TEST".
export default async (): Promise<void> => {
	const {
		URL: siteUrl, // set by Netlify
		FORM_TEST_EMAIL: email,
		MATRIX_HOMESERVER_URL: homeserverUrl,
		MATRIX_ACCESS_TOKEN: accessToken,
		MATRIX_ROOM_ID: roomId
	} = process.env;
	if (!siteUrl || !email || !homeserverUrl || !accessToken || !roomId) {
		console.log('Form self-test: not configured, nothing sent');
		return;
	}

	try {
		const failure = await testForm({
			siteUrl,
			email,
			matrix: { homeserverUrl, accessToken, roomId }
		});
		console.log(`Form self-test: ${failure ? `failed, ${failure}` : 'accepted'}`);
	} catch (error) {
		// sendNotice's messages hold neither the token nor the notice
		console.error(
			'Form self-test: failed, and the notice was not sent:',
			error instanceof Error ? error.message : 'unknown'
		);
	}
};
