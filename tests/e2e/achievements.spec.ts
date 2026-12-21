import { expect, test } from '@playwright/test';

test('home achievements render as editorial rows, not cards', async ({ page }) => {
	await page.goto('/');
	const section = page.locator('section[data-section="achievementsSection"]');
	await section.scrollIntoViewIfNeeded();
	const rows = section.locator('li.draw-line');
	expect(await rows.count()).toBeGreaterThan(0);
	for (const row of await rows.all()) await expect(row.locator('h3')).toHaveCount(1);
	const dated = rows.filter({ has: page.locator('p.tabular-nums') });
	expect(await dated.count()).toBeGreaterThan(0);
	await expect(dated.first().locator('p.tabular-nums')).toHaveText(/^\d{4}$/);
	await expect(section.locator('li.rounded-panel')).toHaveCount(0);
});
