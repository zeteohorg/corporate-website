import { getStore } from '@netlify/blobs';
import { submitChangedPages } from '../src/lib/server/indexnow';

// Not a secret: IndexNow requires the key to be published, see static/<key>.txt.
const INDEXNOW_KEY = 'ab8027dbe005483c9d5ed852e3fb576d';
// The site's primary domain (www redirects here)
const HOST = 'zeteoh.com';

/** The fields used from Netlify's deploy event. */
interface DeploySucceededEvent {
	deploy: { context: string; permalinkUrl: string };
}

// Netlify calls `deploySucceeded` after every successful deploy, because of the method's name:
// https://docs.netlify.com/build/functions/trigger-on-events/
// It tells IndexNow (Bing, Yandex and others) which pages are new or changed. Pages are read from
// the deploy's own permalink, so the CDN cannot answer with the previous version.
export default {
	async deploySucceeded({ deploy }: DeploySucceededEvent) {
		if (deploy.context !== 'production') return;

		try {
			const submitted = await submitChangedPages({
				deployUrl: deploy.permalinkUrl,
				host: HOST,
				key: INDEXNOW_KEY,
				store: getStore('indexnow')
			});
			console.log(`IndexNow: submitted ${submitted.length} page(s)`, submitted);
		} catch (error) {
			console.error('IndexNow: submission failed, the next deploy will retry:', error);
		}
	}
};
