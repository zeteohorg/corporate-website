/**
 * Prints /ja/approval-pack/ to the PDF offered on that page.
 *
 *   pnpm run pack:pdf     builds the site, serves it on PREVIEW_PORT and runs this script
 *   pnpm run check:pack   fails when the text of the built page is newer than the PDF
 *
 * Making the PDF needs Playwright's Chromium and a network connection (the page's web font).
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { packText } from '../src/routes/[lang=lang]/approval-pack/pack-text.ts';

const PAGE = '/ja/approval-pack/';
const BUILT_PAGE = `build${PAGE}index.html`;
const FOLDER = 'static/downloads';
const PDF = `${FOLDER}/zeteoh-approval-pack-ja.pdf`;
const HASH = `${FOLDER}/approval-pack.hash`;
// The page shows the size of the file
const SIZE = 'src/routes/[lang=lang]/approval-pack/pdf.json';
const FONT = 'Noto Sans JP';

const hash = (html) => createHash('sha256').update(packText(html)).digest('hex');

function check() {
	const recorded = readFileSync(HASH, 'utf8').trim();
	if (recorded !== hash(readFileSync(BUILT_PAGE, 'utf8'))) {
		throw new Error(`${PDF} is older than the text of ${PAGE}: run pnpm run pack:pdf`);
	}
	if (statSync(PDF).size !== JSON.parse(readFileSync(SIZE, 'utf8')).bytes) {
		throw new Error(`${PDF} is not the file described in ${SIZE}: run pnpm run pack:pdf`);
	}
	console.log('Approval pack: the PDF matches the page.');
}

async function servedPage(url) {
	for (let attempt = 0; attempt < 60; attempt++) {
		const response = await fetch(url).catch(() => null);
		if (response?.ok) return response.text();
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
	throw new Error(`No answer from ${url}`);
}

async function print() {
	const { chromium } = await import('@playwright/test');
	const { origin } = new URL(`http://localhost:${process.env.PREVIEW_PORT || 4173}`);
	const textHash = hash(await servedPage(origin + PAGE));
	// Another checkout may be served on the same port
	if (textHash !== hash(readFileSync(BUILT_PAGE, 'utf8'))) {
		throw new Error(`${origin} does not serve the site in build/`);
	}

	const browser = await chromium.launch();
	try {
		const page = await browser.newPage({ colorScheme: 'light', locale: 'ja-JP' });
		// Only the site itself and its fonts: no visit is counted
		await page.route(
			(url) => url.origin !== origin && !/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname),
			(route) => route.abort()
		);
		// An unknown browser gets one plain font file per weight. The variable font sent to Chromium
		// would be embedded as over a hundred Type 3 fonts, in a file several times larger.
		await page.route('https://fonts.googleapis.com/**', (route) =>
			route.continue({ headers: { ...route.request().headers(), 'user-agent': 'Mozilla/5.0' } })
		);
		await page.emulateMedia({ media: 'print' });
		await page.goto(origin + PAGE, { waitUntil: 'networkidle' });
		const fontLoaded = await page.evaluate(async (family) => {
			await document.fonts.ready;
			return [...document.fonts].some(
				(font) => font.family.includes(family) && font.status === 'loaded'
			);
		}, FONT);
		if (!fontLoaded) throw new Error(`The font ${FONT} did not load`);

		const pdf = await page.pdf({
			format: 'A4',
			preferCSSPageSize: true,
			displayHeaderFooter: false,
			printBackground: true,
			tagged: true
		});
		mkdirSync(FOLDER, { recursive: true });
		writeFileSync(PDF, pdf);
		writeFileSync(HASH, `${textHash}\n`);
		writeFileSync(SIZE, `{ "bytes": ${pdf.length} }\n`);
		console.log(`${PDF}: ${pdf.length} bytes`);
	} finally {
		await browser.close();
	}
}

try {
	await (process.argv.includes('--check') ? check() : print());
} catch (error) {
	console.error(error.message);
	process.exitCode = 1;
}
