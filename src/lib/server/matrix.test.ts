import { describe, expect, it, vi } from 'vitest';
import { sendNotice } from './matrix';

const options = {
	homeserverUrl: 'https://matrix.example/',
	accessToken: 'secret-token',
	roomId: '!room:matrix.example',
	txnId: 'enquiry-1/2',
	text: 'New enquiry'
};

describe('sendNotice', () => {
	it('puts an m.notice at the encoded room and transaction address', async () => {
		const fetcher = vi.fn<typeof fetch>(async () => new Response('{}'));
		await sendNotice({ ...options, fetch: fetcher });

		expect(fetcher).toHaveBeenCalledOnce();
		const [url, init] = fetcher.mock.calls[0];
		expect(url).toBe(
			'https://matrix.example/_matrix/client/v3/rooms/%21room%3Amatrix.example/send/m.room.message/enquiry-1%2F2'
		);
		expect(init?.method).toBe('PUT');
		expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer secret-token');
		expect(JSON.parse(String(init?.body))).toEqual({ msgtype: 'm.notice', body: 'New enquiry' });
		expect(init?.signal).toBeInstanceOf(AbortSignal);
	});

	it('throws the status when the homeserver refuses', async () => {
		const fetcher = async () => new Response('{"errcode":"M_FORBIDDEN"}', { status: 403 });
		await expect(sendNotice({ ...options, fetch: fetcher })).rejects.toThrow('Matrix returned 403');
	});

	it('keeps the token out of the error when the request fails', async () => {
		const fetcher = async () => {
			throw new TypeError('"Bearer secret-token" is an invalid header value');
		};
		await expect(sendNotice({ ...options, fetch: fetcher })).rejects.toThrow(
			/^Matrix request failed \(TypeError\)$/
		);
	});
});
