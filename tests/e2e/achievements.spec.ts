// New tests need the 5 seeded achievements (`npm run seed`): 3 highlighted on home, all 5 on /about.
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

const SECTION = 'section[data-section="achievementsSection"]';

test('home lists the 3 highlighted achievements and no pager', async ({ page }) => {
	await page.goto('/');
	const section = page.locator(SECTION);
	await expect(section.locator('[data-achievement-item]')).toHaveCount(3);
	await expect(section.locator('[data-achievement-item] h3')).toHaveText([
		'Open source maintainer',
		'Conference speaker',
		'Hackathon winner',
	]);
	await expect(section.locator('[data-achievement-pager]')).toHaveCount(0);
});

test('about paginates 5 achievements three at a time', async ({ page }) => {
	await page.goto('/about');
	const section = page.locator(SECTION);
	const visible = section.locator('[data-achievement-item]:visible');
	await expect(visible).toHaveCount(3);
	const status = section.locator('[data-achievement-status]');
	await expect(status).toHaveText('Page 1 of 2');
	await section.locator('[data-achievement-next]').click();
	await expect(visible).toHaveCount(2);
	await expect(status).toHaveText('Page 2 of 2');
	await expect(section.locator('[data-achievement-next]')).toBeDisabled();
	await section.locator('[data-achievement-prev]').click();
	await expect(visible).toHaveCount(3);
});

test('a row opens its details in a modal and Escape returns focus', async ({ page }) => {
	await page.goto('/');
	const row = page.locator(`${SECTION} [data-achievement-item]`).nth(2);
	await row.scrollIntoViewIfNeeded();
	await row.locator('h3').click();
	const dialog = page.locator('[data-achievement-dialog]');
	await expect(dialog).toBeVisible();
	const detail = dialog.locator('[data-achievement-detail]:visible');
	await expect(detail.locator('h2')).toHaveText('Hackathon winner');
	await expect(detail).toContainText('First place for a content-editing prototype.');
	await expect(detail.locator('a[href="https://example.com/hackathon"]')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(row.locator('[data-achievement-open]')).toBeFocused();
});
