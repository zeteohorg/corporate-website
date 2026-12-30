import { expect, test, type Page } from '@playwright/test';

const LANGUAGES = ['en', 'ja'] as const;
const PAGES = [
	'',
	'industries/construction/',
	'industries/factory/',
	'industries/logistics/',
	'news/',
	'blog/',
	'company/',
	'privacy-policy/'
];

/**
 * Answers requests to other hosts (web fonts, analytics) with an empty 200, so
 * the result depends only on this site and test runs never reach analytics.
 */
async function stubExternalRequests(page: Page, baseURL: string) {
	const { origin } = new URL(baseURL);
	await page.route(
		(url) => url.protocol.startsWith('http') && url.origin !== origin,
		(route) => route.fulfill({ status: 200, body: '' })
	);
}

/** Collects console errors and uncaught exceptions. Call before navigating. */
function collectErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(`${message.text()} (${message.location().url})`);
	});
	page.on('pageerror', (error) => errors.push(`Uncaught: ${error.message}`));
	return errors;
}

for (const lang of LANGUAGES) {
	for (const path of PAGES) {
		const url = `/${lang}/${path}`;

		test(`${url} loads without errors`, async ({ page, baseURL }) => {
			await stubExternalRequests(page, baseURL!);
			const errors = collectErrors(page);

			const response = await page.goto(url);
			// Lets hydration finish, so errors thrown by client code are caught too.
			await page.waitForLoadState('networkidle');

			expect(response?.status()).toBe(200);
			expect(new URL(page.url()).pathname).toBe(url);
			await expect(page).toHaveTitle(/zeteoh/i);
			await expect(page.locator('html')).toHaveAttribute('lang', lang);
			await expect(page.locator('h1').first()).toBeVisible();
			expect(errors).toEqual([]);
		});
	}
}

test('/sitemap.xml lists both languages', async ({ request }) => {
	const response = await request.get('/sitemap.xml');
	expect(response.status()).toBe(200);
	const body = await response.text();
	expect(body).toContain('<urlset');
	expect(body).toContain('/en/');
	expect(body).toContain('/ja/');
});

test('/robots.txt points to the sitemap', async ({ request }) => {
	const response = await request.get('/robots.txt');
	expect(response.status()).toBe(200);
	expect(await response.text()).toMatch(/^Sitemap: https:\/\/.+\/sitemap\.xml$/m);
});
