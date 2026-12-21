import { expect, test } from '@playwright/test';

const locales = [
	{ path: '/', contact: '/contact' },
	{ path: '/id/', contact: '/id/contact' },
];

for (const { path, contact } of locales) {
	test.describe(`footer ${path}`, () => {
		test('has pages nav, contact button, resume link and wordmark', async ({ page }) => {
			await page.goto(path);
			const footer = page.locator('footer');
			await expect(footer.locator('nav').first().locator('a')).toHaveCount(5);
			await expect(footer.locator(`a[data-slot="button"][href="${contact}"]`)).toHaveCount(1);
			await expect(footer.locator('a[data-slot="button"][href$="/resume"]')).toHaveCount(1);
			await expect(footer.locator('p[aria-hidden="true"]')).toHaveCount(1);
		});

		test('stays inside the viewport on desktop', async ({ page }) => {
			await page.setViewportSize({ width: 1280, height: 720 });
			await page.goto(path);
			const box = await page
				.locator(`footer a[href="${contact}"][data-slot="button"]`)
				.boundingBox();
			expect(box).not.toBeNull();
			expect(box!.x + box!.width).toBeLessThanOrEqual(1280 - 16);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
				1280,
			);
		});

		test('does not overflow on mobile', async ({ page }) => {
			await page.setViewportSize({ width: 375, height: 800 });
			await page.goto(path);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
				375,
			);
		});
	});
}
