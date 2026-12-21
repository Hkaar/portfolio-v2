// Needs the 5 seeded experience documents (`npm run seed`): 3 are previewed on home, 5 are listed on /about.
import { expect, test } from '@playwright/test';

const SECTION = 'section[data-section="experienceSection"]';

test.describe('home preview', () => {
	test('shows 3 rows and a "View more" link to the About page', async ({ page }) => {
		await page.goto('/');
		const section = page.locator(SECTION);
		await expect(section.locator('[data-experience-item]')).toHaveCount(3);
		await expect(section.locator('a[href="/about#experience"]')).toBeVisible();
	});

	test('the Indonesian link keeps the locale prefix', async ({ page }) => {
		await page.goto('/id/');
		await expect(page.locator(SECTION).locator('a[href="/id/about#experience"]')).toBeVisible();
	});

	test('a row opens the details dialog and Escape returns focus to it', async ({ page }) => {
		await page.goto('/');
		const row = page.locator(`${SECTION} [data-experience-item]`).first();
		await row.scrollIntoViewIfNeeded();
		await row.locator('h3').click();
		const dialog = page.locator('[data-experience-dialog]');
		await expect(dialog).toBeVisible();
		const detail = dialog.locator('[data-experience-detail]:visible');
		await expect(detail.locator('h2')).toHaveText('Senior Product Engineer');
		await expect(detail.locator('li')).toHaveCount(3);
		await expect(detail.locator('a[href="https://example.com/northwind-labs"]')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
		await expect(row.locator('[data-experience-open]')).toBeFocused();
	});
});

test.describe('about page', () => {
	test('paginates three rows at a time', async ({ page }) => {
		await page.goto('/about');
		const visible = page.locator('[data-experience-item]:visible');
		const status = page.locator('[data-experience-status]');
		const prev = page.locator('[data-experience-prev]');
		const next = page.locator('[data-experience-next]');
		await expect(visible).toHaveCount(3);
		await expect(status).toHaveText('Page 1 of 2');
		await expect(prev).toBeDisabled();

		await next.click();
		await expect(visible).toHaveCount(2);
		await expect(status).toHaveText('Page 2 of 2');
		await expect(next).toBeDisabled();
		await expect(prev).toBeFocused();
		await expect(visible.last()).toContainText('Software Engineering Intern');

		await visible.last().locator('h3').click();
		await expect(page.locator('[data-experience-detail]:visible h2')).toHaveText(
			'Software Engineering Intern',
		);
		await page.keyboard.press('Escape');

		await prev.click();
		await expect(visible).toHaveCount(3);
	});

	test('without JavaScript every row and bullet is visible', async ({ browser }) => {
		const context = await browser.newContext({ javaScriptEnabled: false });
		const page = await context.newPage();
		await page.goto('/about');
		await expect(page.locator('[data-experience-item]:visible')).toHaveCount(5);
		await expect(page.locator('[data-experience-pager]')).toBeHidden();
		const bullets = page.locator('[data-experience-item]').first().locator('ul li');
		await expect(bullets).toHaveCount(3);
		for (const bullet of await bullets.all()) await expect(bullet).toBeVisible();
		await context.close();
	});

	test('does not overflow a 375px viewport', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await page.goto('/about');
		const width = await page.evaluate(() => document.documentElement.scrollWidth);
		expect(width).toBeLessThanOrEqual(375);
	});
});

test('the Indonesian year range stays inside its column', async ({ page }) => {
	for (const width of [768, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/id/about');
		const year = page.locator('[data-experience-item] p.tabular-nums').first();
		const overflow = await year.evaluate((el) => el.scrollWidth - el.clientWidth);
		expect(overflow).toBeLessThanOrEqual(0);
	}
});
