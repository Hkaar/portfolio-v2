import { expect, test } from '@playwright/test';

const count = '[data-carousel-count]';

test.describe('reduced motion', () => {
	test.use({ reducedMotion: 'reduce' });

	test('manual controls work, wrap around and there is no autoplay toggle', async ({ page }) => {
		await page.goto('/');
		const carousel = page.locator('[data-carousel]');
		await carousel.scrollIntoViewIfNeeded();
		await expect(page.locator('[data-carousel-controls]')).toBeVisible();
		await expect(page.locator('[data-carousel-toggle]')).toBeHidden();
		await expect(page.locator(count)).toHaveText('1 / 3');

		await page.locator('[data-carousel-next]').click();
		await expect(page.locator(count)).toHaveText('2 / 3');

		await page.locator('[data-carousel-prev]').click();
		await expect(page.locator(count)).toHaveText('1 / 3');
		await page.locator('[data-carousel-prev]').click();
		await expect(page.locator(count)).toHaveText('3 / 3');
	});
});

test.describe('default motion', () => {
	test('using a control stops autoplay', async ({ page }) => {
		await page.goto('/');
		const toggle = page.locator('[data-carousel-toggle]');
		await page.locator('[data-carousel]').scrollIntoViewIfNeeded();
		await expect(toggle).toBeVisible();
		await expect(toggle).toHaveAttribute('aria-label', 'Pause autoplay');

		await page.locator('[data-carousel-next]').click();
		await expect(toggle).toHaveAttribute('aria-label', 'Start autoplay');
		await expect(page.locator(count)).toHaveText('2 / 3');
	});

	test('autoplay advances to the next slide', async ({ page }) => {
		await page.clock.install();
		await page.goto('/');
		await page.locator('[data-carousel]').scrollIntoViewIfNeeded();
		await expect(page.locator('[data-carousel-toggle]')).toBeVisible();
		await page.clock.runFor(6500);
		await expect(page.locator(count)).toHaveText('2 / 3');
	});
});
