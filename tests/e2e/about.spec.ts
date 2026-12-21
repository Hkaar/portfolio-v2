import { expect, test } from '@playwright/test';

const phone = { width: 375, height: 812 };

test('the about intro starts with the About h1, keeps the name on one line and a small avatar on phones', async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.goto('/about');
	expect(
		await page
			.locator('main h1, main h2')
			.first()
			.evaluate((el) => el.tagName),
	).toBe('H1');
	await expect(page.locator('main h1')).toHaveText('About');
	const name = page.locator('main h2').first();
	const lines = await name.evaluate((el) => {
		const style = getComputedStyle(el);
		return el.getBoundingClientRect().height / parseFloat(style.lineHeight);
	});
	expect(lines).toBeLessThan(1.5);

	await page.setViewportSize(phone);
	await page.reload();
	const avatar = await page.locator('main section img').first().boundingBox();
	expect(avatar?.width ?? Infinity).toBeLessThanOrEqual(200);
});
