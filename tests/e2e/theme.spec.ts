import { expect, test } from '@playwright/test';

const toggle = '[data-theme-toggle]:visible';

test.describe('theme', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
		await page.evaluate(() => localStorage.clear());
		await page.reload();
	});

	test('toggle flips data-theme and persists it in localStorage', async ({ page }) => {
		const before = await page.locator('html').getAttribute('data-theme');
		await page.locator(toggle).click();
		const next = before === 'dark' ? 'light' : 'dark';
		await expect(page.locator('html')).toHaveAttribute('data-theme', next);
		expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe(next);
		await expect(page.locator(toggle)).toHaveAttribute('aria-pressed', String(next === 'dark'));
	});

	test('the chosen theme survives a client-side navigation', async ({ page }) => {
		await page.locator(toggle).click();
		const chosen = await page.locator('html').getAttribute('data-theme');
		await page.locator('a[href="/id/"]:visible').first().click();
		await page.waitForURL('**/id/');
		await expect(page.locator('html')).toHaveAttribute('data-theme', chosen as string);
		await expect(page.locator(toggle)).toHaveAttribute('aria-pressed', String(chosen === 'dark'));
	});

	test('a stored theme applies on a fresh load before interaction', async ({ page }) => {
		await page.evaluate(() => localStorage.setItem('theme', 'dark'));
		await page.reload();
		await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	});
});
