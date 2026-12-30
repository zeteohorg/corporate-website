import { expect, test, type APIRequestContext } from '@playwright/test';

const LANGUAGES = ['en', 'ja'] as const;
const SECTIONS = ['news', 'blog', 'shows'] as const;
const POST = /^\/(en|ja)\/(news|blog|shows)\/[^/]+\/$/;

const withSlash = (path: string) => (path.endsWith('/') ? path : `${path}/`);

async function getText(request: APIRequestContext, path: string): Promise<string> {
	const response = await request.get(path);
	expect(response.status(), path).toBe(200);
	return response.text();
}

/** Paths of all addresses in the sitemap. */
async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
	const xml = await getText(request, '/sitemap.xml');
	return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
}

/**
 * Paths of the plain links in the HTML as served, before any script runs.
 * Links within the page (#…) and to other sites do not count.
 */
async function linkedPaths(request: APIRequestContext, path: string): Promise<Set<string>> {
	const html = await getText(request, path);
	const base = new URL(path, 'http://site.invalid');
	// Attribute values may contain ">", so quoted values are skipped as a whole.
	const hrefs = [...html.matchAll(/<a(?:\s+[^\s=>"]+(?:="[^"]*")?)*?\s+href="([^"]*)"/g)]
		.map(([, href]) => href)
		.filter((href) => !href.startsWith('#'))
		.map((href) => new URL(href, base))
		.filter((url) => url.origin === base.origin);
	return new Set(hrefs.map((url) => withSlash(url.pathname)));
}

/** Fails with the addresses that `from` does not link to. */
async function expectLinked(request: APIRequestContext, from: string, paths: string[]) {
	expect(paths.length, `sitemap addresses to look for on ${from}`).toBeGreaterThan(0);
	const linked = await linkedPaths(request, from);
	const unlinked = paths.filter((path) => !linked.has(withSlash(path)));
	expect(unlinked, `${from} has no link to: ${unlinked.join(', ')}`).toEqual([]);
}

for (const lang of LANGUAGES) {
	test(`/${lang}/ links to every static page`, async ({ request }) => {
		const paths = await sitemapPaths(request);
		await expectLinked(
			request,
			`/${lang}/`,
			paths.filter((path) => path.startsWith(`/${lang}/`) && !POST.test(path))
		);
	});

	for (const section of SECTIONS) {
		test(`/${lang}/${section}/ links to every post`, async ({ request }) => {
			const list = `/${lang}/${section}/`;
			const paths = await sitemapPaths(request);
			await expectLinked(
				request,
				list,
				paths.filter((path) => path.startsWith(list) && POST.test(path))
			);
		});
	}
}

test.describe('mobile menu', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	test.beforeEach(async ({ page, baseURL }) => {
		const { origin } = new URL(baseURL!);
		await page.route(
			(url) => url.protocol.startsWith('http') && url.origin !== origin,
			(route) => route.fulfill({ status: 200, body: '' })
		);
		await page.goto('/en/');
		await page.waitForLoadState('networkidle');
	});

	test('closed: links are in the document but not reachable by keyboard', async ({ page }) => {
		const menu = page.locator('#mobile-menu');
		await expect(menu.locator('a[href="/en/news/"]')).toHaveCount(1);
		await expect(menu).toBeHidden();

		await page.getByRole('button', { name: 'Open menu' }).focus();
		await page.keyboard.press('Tab');
		const focusInMenu = await menu.evaluate((el) => el.contains(document.activeElement));
		expect(focusInMenu).toBe(false);
	});

	test('opens over the whole screen, closes on Escape and returns focus', async ({ page }) => {
		const menu = page.locator('#mobile-menu');
		const trigger = page.getByRole('button', { name: 'Open menu' });
		await trigger.click();
		await expect(menu).toBeVisible();
		expect(await menu.boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 });

		await page.keyboard.press('Escape');
		await expect(menu).toBeHidden();
		await expect(trigger).toBeFocused();
	});

	test('a page link navigates and an in-page link scrolls; both close it', async ({ page }) => {
		const menu = page.locator('#mobile-menu');
		await page.getByRole('button', { name: 'Open menu' }).click();
		await menu.locator('a[href="#poc"]').click();
		await expect(menu).toBeHidden();
		await expect(page).toHaveURL(/\/en\/#poc$/);
		await expect(page.locator('#poc')).toBeInViewport();

		await page.getByRole('button', { name: 'Open menu' }).click();
		await menu.getByRole('link', { name: 'Company', exact: true }).click();
		await expect(page).toHaveURL(/\/en\/company\/$/);
		await expect(menu).toBeHidden();
	});

	test('closes when the window grows to the desktop layout', async ({ page }) => {
		await page.getByRole('button', { name: 'Open menu' }).click();
		await page.setViewportSize({ width: 1280, height: 844 });
		await expect(page.locator('#mobile-menu')).not.toHaveAttribute('open');
	});
});
