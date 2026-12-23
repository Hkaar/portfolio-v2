import { expect, test, type Page } from '@playwright/test';

/** True once the canvas has at least one painted pixel. */
const painted = (page: Page, selector: string) =>
	page.locator(selector).evaluate((canvas: HTMLCanvasElement) => {
		if (!canvas.width) return false;
		const pixels = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data;
		return !!pixels && pixels.some((value, index) => index % 4 === 3 && value > 0);
	});

test.describe('dot effects on the home page', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
	});

	test('the hero dots draw at the top and beside the bio', async ({ page }) => {
		const hero = 'canvas[data-dots="hero"]';
		await expect.poll(() => painted(page, hero)).toBe(true);
		await page
			.locator('[data-section="aboutSection"]')
			.evaluate((el) => el.scrollIntoView({ block: 'center' }));
		await expect.poll(() => painted(page, hero)).toBe(true);
	});

	test('the footer name turns into dots', async ({ page }) => {
		const mark = page.locator('[data-footer-dots]');
		await mark.scrollIntoViewIfNeeded();
		await expect(mark).toHaveAttribute('data-dots-ready', '');
		await expect(mark).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
		await expect.poll(() => painted(page, 'canvas[data-dots="footer"]')).toBe(true);
	});

	test('the CTA panel shows a magnetic grid in place of the trail', async ({ page }) => {
		const panel = page.locator('.cta-panel');
		await panel.scrollIntoViewIfNeeded();
		await panel.hover();
		await expect.poll(() => painted(page, 'canvas[data-dots="grid"]')).toBe(true);
		await expect(panel.locator('canvas[data-trail]')).toHaveCount(0);
	});
});
