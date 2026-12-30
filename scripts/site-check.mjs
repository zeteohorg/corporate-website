/**
 * Reads the published site the way a search engine does and prints a Markdown report.
 * Exits with 1 when anything is wrong. The checks: src/lib/server/site-check.ts.
 *
 *   pnpm run check:site                                        the live site
 *   pnpm run check:site --origin http://localhost:4317 \
 *     --public-origin https://zeteoh.com --skip-root           a local preview
 *
 * --public-origin is the origin the site was built for (PUBLIC_ORIGIN), when it is not the one
 * that serves it. --skip-root is needed locally: the host redirects "/", not the site itself.
 */
import http from 'node:http';
import https from 'node:https';
import { parseArgs } from 'node:util';
import { checkSite, formatReport } from '../src/lib/server/site-check.ts';

const USER_AGENT = 'site-check/1.0 (automated check of this site by its owner)';
const TIMEOUT_MS = 10_000;

// Not fetch(): it adds "Accept-Language: *" to a request that has no such header,
// and the check of the root address needs one without it.
const get = async (url, headers = {}) => {
	const { request } = url.startsWith('https:') ? https : http;
	const response = await new Promise((resolve, reject) => {
		const signal = AbortSignal.timeout(TIMEOUT_MS);
		const options = { headers: { 'user-agent': USER_AGENT, ...headers }, signal };
		request(url, options, resolve).on('error', reject).end();
	});
	let body = '';
	response.setEncoding('utf8');
	for await (const chunk of response) body += chunk;
	return { status: response.statusCode, headers: response.headers, body };
};

const { values } = parseArgs({
	options: {
		origin: { type: 'string', default: 'https://zeteoh.com' },
		'public-origin': { type: 'string' },
		'skip-root': { type: 'boolean', default: false }
	}
});

const result = await checkSite({
	origin: values.origin,
	publicOrigin: values['public-origin'],
	checkRoot: !values['skip-root'],
	get
});
process.stdout.write(formatReport(result));
if (result.problems.length > 0) process.exitCode = 1;
