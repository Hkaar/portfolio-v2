import { expect, test, type Locator } from '@playwright/test';

// No reveal transforms in the measurements.
test.use({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });

/** Makes the first card much taller than its neighbour. */
async function lengthenFirst(items: Locator) {
	await items
		.first()
		.locator('article')
		.evaluate((article) => {
			const paragraph = document.createElement('p');
			paragraph.textContent = 'word '.repeat(200);
			article.append(paragraph);
		});
}

const boxes = (items: Locator) =>
	items.evaluateAll((list) =>
		list.map((item) => {
			const { left, top, bottom, height } = item.getBoundingClientRect();
			return { left, top, bottom, height };
		}),
	);

test.describe('card masonry', () => {
	test('the next project card moves up into the shorter column', async ({ page }) => {
		await page.goto('/projects');
		const items = page.locator('main ul[data-masonry-on] > li');
		await expect(items).toHaveCount(4);
		await lengthenFirst(items);
		await expect
			.poll(async () => {
				const [first, second, third] = await boxes(items);
				const gap = third!.top - second!.bottom;
				return {
					sameColumn: third!.left === second!.left,
					gap: gap >= 23 && gap <= 29,
					ownHeight: second!.height < first!.height,
				};
			})
			.toEqual({ sameColumn: true, gap: true, ownHeight: true });
	});

	test('a blog card keeps its own height next to a taller one', async ({ page }) => {
		await page.goto('/blog');
		const items = page.locator('[data-post-page] ul[data-masonry-on] > li');
		await expect(items).toHaveCount(2);
		await lengthenFirst(items);
		await expect
			.poll(async () => {
				const [first, second] = await boxes(items);
				return first!.height - second!.height;
			})
			.toBeGreaterThan(100);
	});
});
