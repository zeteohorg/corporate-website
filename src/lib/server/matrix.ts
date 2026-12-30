const TIMEOUT_MS = 5_000;

// Room ids start with "!", which encodeURIComponent leaves as it is
const encode = (part: string) => encodeURIComponent(part).replaceAll('!', '%21');

export interface NoticeOptions {
	homeserverUrl: string;
	accessToken: string;
	roomId: string;
	/** The homeserver posts only once for the same id, so a retry must reuse it. */
	txnId: string;
	text: string;
	fetch?: typeof fetch;
}

/**
 * Posts a plain-text notice to a Matrix room:
 * https://spec.matrix.org/latest/client-server-api/#put_matrixclientv3roomsroomidsendeventtypetxnid
 * Throws if it is not accepted. The error message never holds the token or the text.
 */
export async function sendNotice(options: NoticeOptions): Promise<void> {
	const { homeserverUrl, accessToken, roomId, txnId, text, fetch: fetcher = fetch } = options;
	const url =
		`${homeserverUrl.replace(/\/+$/, '')}/_matrix/client/v3/rooms/${encode(roomId)}` +
		`/send/m.room.message/${encode(txnId)}`;

	let response: Response;
	try {
		response = await fetcher(url, {
			method: 'PUT',
			headers: {
				Authorization: `Bearer ${accessToken}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ msgtype: 'm.notice', body: text }),
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
	} catch (error) {
		// Only the error's name: the message for a malformed token quotes the token
		throw new Error(`Matrix request failed (${error instanceof Error ? error.name : 'unknown'})`);
	}
	if (!response.ok) throw new Error(`Matrix returned ${response.status}`);
}
