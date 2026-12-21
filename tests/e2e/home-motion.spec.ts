import { expect, test, type Page } from '@playwright/test';

const IDENTITY = 'matrix(1, 0, 0, 1, 0, 0)';

/** The computed transform of every `.draw-line::before`. */
const lineTransforms = (page: Page) =>
	page
		.locator('.draw-line')
		.evaluateAll((els) => els.map((el) => getComputedStyle(el, '::before').transform));

test('a scrolled-to divider draws in to full width', async ({ page }) => {
	await page.goto('/');
	const line = page.locator('section[data-section="achievementsSection"] li.draw-line').first();
	await line.scrollIntoViewIfNeeded();
	await expect
		.poll(() => line.evaluate((el) => getComputedStyle(el, '::before').transform), {
			timeout: 5000,
		})
		.toBe(IDENTITY);
});

test.describe('reduced motion', () => {
	test.use({ reducedMotion: 'reduce' });

	test('the hero title is not split or hidden and dividers are fully drawn', async ({ page }) => {
		await page.goto('/');
		const title = page.locator('[data-hero-intro="title"]');
		await expect(title.locator('[aria-hidden="true"]')).toHaveCount(0);
		await expect(title).not.toHaveAttribute('aria-label', /.+/);
		await expect(title).toHaveCSS('visibility', 'visible');

		const transforms = await lineTransforms(page);
		expect(transforms.length).toBeGreaterThan(0);
		for (const transform of transforms) expect(transform).toBe(IDENTITY);
	});
});

test.describe('no JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('hero text and divider lines are visible', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('[data-hero-intro="title"]')).toHaveCSS('visibility', 'visible');
		await expect(page.locator('[data-hero-intro="meta"]')).toHaveCSS('visibility', 'visible');

		const transforms = await lineTransforms(page);
		expect(transforms.length).toBeGreaterThan(0);
		for (const transform of transforms) expect(transform).toBe(IDENTITY);
	});
});

test('the hero title keeps one accessible name after the intro', async ({ page }) => {
	await page.goto('/');
	const title = page.locator('[data-hero-intro="title"]');
	await expect(title).toHaveCSS('visibility', 'visible');
	const text = ((await title.textContent()) ?? '').replace(/\s+/g, ' ').trim();
	await expect(title).toHaveAttribute('aria-label', text);
	await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
});
