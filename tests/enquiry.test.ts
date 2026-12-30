import { expect, test, type Page } from '@playwright/test';

const LANGUAGES = ['en', 'ja'] as const;

type Post = { path: string; body: URLSearchParams };

/**
 * Answers every POST, and every request to another host, with an empty 200: no
 * test ever sends a real submission. Returns the posts made to this site.
 */
async function interceptPosts(page: Page, baseURL: string): Promise<Post[]> {
	const { origin } = new URL(baseURL);
	const posts: Post[] = [];
	await page.route(/^https?:/, async (route) => {
		const request = route.request();
		const url = new URL(request.url());
		const isPost = request.method() === 'POST';
		if (url.origin === origin && !isPost) return route.continue();
		if (url.origin === origin) {
			posts.push({ path: url.pathname, body: new URLSearchParams(request.postData() ?? '') });
		}
		return route.fulfill({ status: 200, body: '' });
	});
	return posts;
}

async function open(page: Page, url: string) {
	await page.goto(url);
	// Lets hydration finish: before that the browser would submit the form itself.
	await page.waitForLoadState('networkidle');
}

const enquiryForm = (page: Page) => page.locator('form[name=contact-form]');
const submit = (page: Page) => enquiryForm(page).locator('button').last().click();

async function fillAndSubmit(page: Page) {
	const form = enquiryForm(page);
	await form.locator('[name=name]').fill('Test Person');
	await form.locator('[name=email]').fill('test@example.com');
	await form.locator('[name=company]').fill('Example Inc.');
	await submit(page);
}

for (const lang of LANGUAGES) {
	const home = `/${lang}/`;

	test.describe(home, () => {
		let posts: Post[];
		test.beforeEach(async ({ page, baseURL }) => {
			posts = await interceptPosts(page, baseURL!);
		});

		async function expectSent(page: Page, door: string, from = home) {
			await expect(page).toHaveURL(new RegExp(`/${lang}/thanks/$`));
			expect(posts.map(({ path }) => path)).toEqual([home]);
			const [{ body }] = posts;
			expect(body.getAll('form-name')).toEqual(['contact-form']);
			expect(body.getAll('sf_page')).toEqual([from]);
			expect(body.getAll('sf_door')).toEqual([door]);
		}

		test('an empty form posts nothing and focuses the first invalid field', async ({ page }) => {
			await open(page, home);
			await submit(page);
			await expect(enquiryForm(page).locator('[name=name]')).toBeFocused();
			expect(posts).toEqual([]);
		});

		test('a filled form is posted and leads to the thanks page', async ({ page }) => {
			await open(page, home);
			await fillAndSubmit(page);
			await expectSent(page, '');
		});

		test('the address selects the embedding door', async ({ page }) => {
			await open(page, `${home}?door=embed#poc`);
			await expect(enquiryForm(page).locator('[name=sf_door]')).toHaveValue('embed');
			await fillAndSubmit(page);
			await expectSent(page, 'embed');
		});

		test('the embedding card leads to its page, whose form sends its door', async ({ page }) => {
			await open(page, home);
			const card = page.locator('[aria-labelledby=doors-heading]');
			await card.locator(`a[href="${home}embed/"]`).click();
			await expect(page).toHaveURL(new RegExp(`${home}embed/$`));
			await fillAndSubmit(page);
			await expectSent(page, 'embed', `${home}embed/`);
		});
	});
}
