import { expect, test, type Page } from '@playwright/test';

const barWidth = (page: Page) =>
	page.evaluate(
		() => document.querySelector('[data-nav-progress]')?.getBoundingClientRect().width ?? -1,
	);

test('a slow navigation shows the progress bar and a fast one does not', async ({ page }) => {
	await page.goto('/');
	await page.route('**/projects*', async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 1500));
		await route.continue();
	});
	await page.locator('header nav a[href="/projects"]').first().click();
	await expect(page.locator('html')).toHaveAttribute('data-navigating', 'true');
	await expect
		.poll(async () => (await page.locator('[data-nav-progress]').boundingBox())?.width ?? 0)
		.toBeGreaterThan(20);
	await expect(page).toHaveURL(/\/projects\/?$/);
	await expect(page.locator('html')).not.toHaveAttribute('data-navigating', /.*/);
	expect(await barWidth(page)).toBe(0);

	// Fast case: the 150ms delay holds the bar at zero width.
	await page.unroute('**/projects*');
	await page.goto('/');
	await page.locator('header nav a[href="/about"]').first().click();
	await page.waitForURL(/\/about\/?$/);
	expect(await barWidth(page)).toBe(0);
});

test('a lazy image shows a shimmer until it loads, then settles', async ({ page }) => {
	await page.route('https://cdn.sanity.io/**', async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 1500));
		await route.fulfill({
			contentType: 'image/png',
			body: Buffer.from(
				'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
				'base64',
			),
		});
	});
	await page.goto('/about');
	const avatar = page.locator('main section img').first();
	await expect(avatar).not.toHaveAttribute('data-loaded', /.*/);
	await expect(avatar).toHaveCSS('background-image', /linear-gradient/);
	await expect(avatar).toHaveAttribute('data-loaded', '');
	await expect(avatar).toHaveCSS('background-image', 'none');

	// Eager images (LCP candidates) never get a placeholder.
	await page.goto('/');
	await expect(page.locator('main img[loading="eager"][data-load]')).toHaveCount(0);
});
