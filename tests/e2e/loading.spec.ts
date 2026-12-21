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
