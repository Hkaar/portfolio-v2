import { expect, test } from '@playwright/test';

test('home status renders as an editorial strip, not a card', async ({ page }) => {
	await page.goto('/');
	const section = page.locator('section[data-section="statusSection"]');
	await expect(section).toContainText('Open for product work');
	const rows = section.locator('dl > div');
	await expect(rows).toHaveCount(3);
	await expect(rows.first().locator('dt')).toHaveText('Currently building');
	await expect(rows.first().locator('dd')).toHaveText('A content-driven portfolio');
	await expect(section.locator('[class*="bg-accent"]')).toHaveCount(0);
	await expect(section.locator('.rounded-panel')).toHaveCount(0);
});

test('indonesian status lists its facts', async ({ page }) => {
	await page.goto('/id/');
	const section = page.locator('section[data-section="statusSection"]');
	await expect(section.locator('dd').filter({ hasText: 'Jakarta' })).toHaveCount(1);
});
