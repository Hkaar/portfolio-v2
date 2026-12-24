import { expect, test } from '@playwright/test';

test.describe('home', () => {
	test('English home renders the hero and the seeded sections', async ({ page }) => {
		const response = await page.goto('/');
		expect(response?.status()).toBe(200);
		await expect(page.locator('h1')).toContainText('Shava');
		// Seed has 11 enabled sections; githubSection is not rendered until M7.
		await expect(page.locator('[data-section]')).toHaveCount(10);
		await expect(page.locator('[data-hero-intro="meta"]')).toContainText('Product Engineer');
	});

	test('Indonesian home renders under /id/', async ({ page }) => {
		const response = await page.goto('/id/');
		expect(response?.status()).toBe(200);
		await expect(page.locator('h1')).toContainText('Shava');
		await expect(page.locator('html')).toHaveAttribute('lang', 'id');
		await expect(page.locator('[data-hero-intro="meta"]')).toContainText('Product Engineer');
	});

	test('every rendered section has a unique anchor id', async ({ page }) => {
		await page.goto('/');
		const ids = await page.locator('[data-section]').evaluateAll((els) => els.map((el) => el.id));
		expect(ids.every((id) => id.length > 0)).toBe(true);
		expect(new Set(ids).size).toBe(ids.length);
	});

	test('home has one h1 and every image has alt text', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('h1')).toHaveCount(1);
		const missingAlt = await page.locator('img:not([alt])').count();
		expect(missingAlt).toBe(0);
	});

	test('smooth scroll (Lenis) boots on the home page', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('html.lenis')).toHaveCount(1);
	});

	test('the hero buttons are inside the first view', async ({ page }) => {
		for (const { path, prefix } of [
			{ path: '/', prefix: '' },
			{ path: '/id/', prefix: '/id' },
		]) {
			for (const [width, height] of [
				[1440, 900],
				[1280, 720],
				[768, 1024],
				[390, 844],
				[360, 640],
			] as const) {
				await page.setViewportSize({ width, height });
				await page.goto(path);
				await page.evaluate(() => document.fonts.ready);
				const actions = page.locator('[data-hero-actions]');
				for (const route of ['/projects', '/resume', '/contact']) {
					await expect(actions.locator(`a[href="${prefix}${route}"]`)).toHaveCount(1);
				}
				// Polls, because the intro moves the row up into place.
				await expect
					.poll(
						async () => {
							const box = await actions.boundingBox();
							return box ? box.y + box.height : Infinity;
						},
						{ message: `${path} ${width}x${height}` },
					)
					.toBeLessThanOrEqual(height);
			}
		}
	});
});

test('the dev alias shows on About and in the footer, in both locales', async ({ page }) => {
	await page.goto('/about');
	await expect(page.locator('h1')).toHaveText('About');
	await expect(page.locator('main h2').first()).toHaveText('Shava Jaya');
	await expect(page.locator('main')).toContainText('a.k.a. Hkaar');
	await expect(page.locator('footer')).toContainText('a.k.a. Hkaar');
	await page.goto('/id/about');
	await expect(page.locator('main')).toContainText('alias Hkaar');
});
