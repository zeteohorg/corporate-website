import { buildNotice, type FormSubmission } from '../src/lib/server/enquiry-notice';
import { sendNotice } from '../src/lib/server/matrix';

// The project has no Node type definitions
declare const process: { env: Record<string, string | undefined> };

async function notify(request: Request): Promise<void> {
	const {
		MATRIX_HOMESERVER_URL: homeserverUrl,
		MATRIX_ACCESS_TOKEN: accessToken,
		MATRIX_ROOM_ID: roomId,
		ENQUIRY_INBOX_URL: inboxUrl
	} = process.env;
	if (!homeserverUrl || !accessToken || !roomId) {
		console.log('Enquiry notice: Matrix is not configured, nothing sent');
		return;
	}

	let submission: FormSubmission | undefined;
	try {
		submission = (await request.json())?.payload;
	} catch {
		// Reported below. The parser's own message is not logged: it can quote the payload.
	}
	if (!submission || typeof submission !== 'object') {
		console.error('Enquiry notice: the event has no readable submission');
		return;
	}

	try {
		await sendNotice({
			homeserverUrl,
			accessToken,
			roomId,
			// Without an id, a possible duplicate is better than a lost notice
			txnId: `enquiry-${submission.id || crypto.randomUUID()}`,
			text: buildNotice(submission, inboxUrl)
		});
		console.log('Enquiry notice: sent');
	} catch (error) {
		// sendNotice's messages hold neither the token nor the notice
		console.error('Enquiry notice: not sent:', error instanceof Error ? error.message : 'unknown');
	}
}

// Netlify runs this after every verified form submission, because of the file's name:
// https://docs.netlify.com/build/functions/trigger-on-events/#legacy-filename-convention
// The newer `formSubmitted` method is not used: its event holds only the form's fields, without
// the submission's id (needed so that a retry cannot post twice) or its time.
export default async (request: Request): Promise<Response> => {
	await notify(request);
	return new Response('ok');
};
