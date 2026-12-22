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

	test('Previous/Next step through the items without closing the dialog', async ({ page }) => {
		await page.goto('/');
		const rows = page.locator(`${SECTION} [data-experience-item]`);
		await rows.first().scrollIntoViewIfNeeded();
		await rows.first().locator('h3').click();
		const dialog = page.locator('[data-experience-dialog]');
		const count = dialog.locator('[data-experience-count]');
		const prev = dialog.locator('[data-experience-step="prev"]');
		const next = dialog.locator('[data-experience-step="next"]');
		const title = dialog.locator('[data-experience-detail]:visible h2');
		await expect(count).toHaveText('1 of 3');
		await expect(prev).toBeDisabled();
		const first = await title.textContent();

		await next.click();
		await expect(count).toHaveText('2 of 3');
		await expect(title).not.toHaveText(first ?? '');
		await expect(dialog).toHaveAttribute('aria-labelledby', (await title.getAttribute('id')) ?? '');

		await next.click();
		await expect(count).toHaveText('3 of 3');
		await expect(next).toBeDisabled();
		await expect(prev).toBeFocused();

		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
		await expect(rows.nth(2).locator('[data-experience-open]')).toBeFocused();
	});
});

test('reduced motion removes the dialog fade', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	const row = page.locator(`${SECTION} [data-experience-item]`).first();
	await row.scrollIntoViewIfNeeded();
	await row.locator('h3').click();
	const dialog = page.locator('[data-experience-dialog]');
	await expect(dialog).toBeVisible();
	// global.css clamps every duration to 0.01ms, which is imperceptible.
	const seconds = await dialog.evaluate((el) => ({
		dialog: parseFloat(getComputedStyle(el).transitionDuration),
		backdrop: parseFloat(getComputedStyle(el, '::backdrop').transitionDuration),
	}));
	expect(seconds.dialog).toBeLessThan(0.001);
	expect(seconds.backdrop).toBeLessThan(0.001);
});

test.describe('about page', () => {
	test('paginates three rows at a time', async ({ page }) => {
		await page.goto('/about');
		const visible = page.locator('[data-experience-item]:visible');
		const status = page.locator('[data-experience-status]');
		const prev = page.locator('[data-experience-prev]');
		const next = page.locator('[data-experience-next]');
		const number = page.locator('[data-experience-page]');
		await expect(visible).toHaveCount(3);
		await expect(status).toHaveText('Page 1 of 2');
		await expect(number).toHaveText('01');
		await expect(prev).toBeDisabled();

		await next.click();
		await expect(visible).toHaveCount(2);
		await expect(status).toHaveText('Page 2 of 2');
		await expect(number).toHaveText('02');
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

	test('stepping back across the page boundary keeps focus on a visible row', async ({ page }) => {
		await page.goto('/about');
		await page.locator('[data-experience-next]').click();
		const visible = page.locator('[data-experience-item]:visible');
		await visible.last().locator('h3').click();
		const dialog = page.locator('[data-experience-dialog]');
		const count = dialog.locator('[data-experience-count]');
		await expect(count).toHaveText('5 of 5');
		const prev = dialog.locator('[data-experience-step="prev"]');
		await prev.click();
		await prev.click();
		// Item 3 sits on the hidden first page; Escape returns to the last visible row, item 4.
		await expect(count).toHaveText('3 of 5');
		await page.keyboard.press('Escape');
		await expect(visible.first().locator('[data-experience-open]')).toBeFocused();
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
