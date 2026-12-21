import { expect, test } from '@playwright/test';

for (const path of ['/resume', '/id/resume']) {
	test.describe(path, () => {
		test('has one h1, a toolbar inside the gutters and a non-display name size', async ({
			page,
		}) => {
			await page.goto(path);
			await expect(page.locator('h1')).toHaveCount(1);
			expect((await page.locator('h1').innerText()).trim()).not.toBe('');

			const box = await page.locator('.no-print a[href$="/resume.pdf"]').boundingBox();
			expect(box).not.toBeNull();
			expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width - 16);

			// text-display is ~17vw (~217px at 1280); the name uses text-h2 (~58px).
			const size = await page
				.locator('h1')
				.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
			expect(size).toBeLessThan(100);
		});

		test('print hides site chrome and shows every hairline without scrolling', async ({ page }) => {
			await page.goto(path);
			await page.emulateMedia({ media: 'print' });
			for (const selector of ['header[data-header]', 'footer', '.no-print', '[data-a11y-open]']) {
				await expect(page.locator(selector).first()).toBeHidden();
			}
			// Browsers drop backgrounds in print by default, so the hairline must be a border.
			const lines = await page.locator('.resume .draw-line').evaluateAll((els) =>
				els.map((el) => {
					const style = getComputedStyle(el, '::before');
					return {
						transform: style.transform,
						border: style.borderTopStyle,
						width: style.borderTopWidth,
					};
				}),
			);
			expect(lines.length).toBeGreaterThan(0);
			for (const line of lines) {
				expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(line.transform);
				expect(line.border).toBe('solid');
				expect(parseFloat(line.width)).toBeGreaterThan(0);
			}
		});
	});
}
