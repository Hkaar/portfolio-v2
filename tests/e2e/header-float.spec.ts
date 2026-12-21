import { expect, test } from '@playwright/test';

const bar = 'header[data-header] > div:first-child';

for (const path of ['/', '/id/']) {
	test(`header floats after scroll on ${path}`, async ({ page }) => {
		await page.goto(path);
		const header = page.locator('header[data-header]');
		await expect(header).not.toHaveAttribute('data-floating', '');
		const full = (await page.locator(bar).boundingBox())?.width ?? 0;

		await page.evaluate(() => window.scrollTo(0, 400));
		await expect(header).toHaveAttribute('data-floating', '');
		await expect
			.poll(async () => Math.abs(((await page.locator(bar).boundingBox())?.width ?? 0) - full))
			.toBeLessThanOrEqual(1);
		await expect(page.locator(bar)).not.toHaveCSS('border-top-left-radius', '0px');

		await page.evaluate(() => window.scrollTo(0, 0));
		await expect(header).not.toHaveAttribute('data-floating', '');
	});
}

test('header float state resets and re-inits after a client-side navigation', async ({ page }) => {
	await page.goto('/');
	await page.evaluate(() => window.scrollTo(0, 400));
	await expect(page.locator('header[data-header]')).toHaveAttribute('data-floating', '');

	await page.locator('header[data-header] nav a[href="/projects"]').click();
	await page.waitForURL('**/projects');
	await page.waitForFunction(() => window.scrollY === 0);
	const header = page.locator('header[data-header]');
	await expect(header).not.toHaveAttribute('data-floating', '');

	await page.evaluate(() => window.scrollTo(0, 400));
	await expect(header).toHaveAttribute('data-floating', '');
});
