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

test.describe('hero dots on a phone', () => {
	test.use({
		viewport: { width: 412, height: 839 },
		deviceScaleFactor: 2.625,
		isMobile: true,
		hasTouch: true,
	});

	test('the canvas stays light and scrolls with the page', async ({ page }) => {
		const hero = 'canvas[data-dots="hero"]';
		await page.goto('/');
		await expect.poll(() => painted(page, hero)).toBe(true);

		const { scale, moved } = await page.locator(hero).evaluate((canvas: HTMLCanvasElement) => {
			// No frame runs inside this callback, so only the browser itself can move the canvas.
			const before = canvas.getBoundingClientRect().top;
			window.scrollBy({ top: 100, behavior: 'instant' });
			return {
				scale: canvas.width / canvas.clientWidth,
				moved: before - canvas.getBoundingClientRect().top,
			};
		});
		expect(scale).toBeCloseTo(1.5, 1);
		expect(moved).toBeCloseTo(100, 0);
	});
});
