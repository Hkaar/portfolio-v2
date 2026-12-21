import { expect, test, type Page } from '@playwright/test';

const rail = '[data-page-progress]';
const active = `${rail} [aria-current="true"]`;

async function ticks(page: Page) {
	await expect(page.locator(rail)).toBeVisible();
	return page.locator(`${rail} .page-progress-tick`);
}

test('home: one tick per section, and the active tick follows the scroll', async ({ page }) => {
	await page.goto('/');
	const all = await ticks(page);
	const sections = await page.locator('main > section[data-section]').count();
	await expect(all).toHaveCount(sections);
	await expect(page.locator(active)).toHaveCount(1);
	await expect(all.first()).toHaveAttribute('aria-current', 'true');

	await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
	await expect(all.last()).toHaveAttribute('aria-current', 'true');
	await expect(all.last().locator('i')).toHaveCSS('width', '20px');
});

test('home: clicking a tick scrolls to its section', async ({ page }) => {
	await page.goto('/');
	const all = await ticks(page);
	await all.nth(2).click();
	await expect(all.nth(2)).toHaveAttribute('aria-current', 'true');
	expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
});

test('home: dragging the rail down scrubs to the section under the pointer, without a click jump', async ({
	page,
}) => {
	await page.goto('/');
	const all = await ticks(page);
	const first = (await all.first().boundingBox())!;
	const last = (await all.last().boundingBox())!;
	const x = first.x + first.width / 2;
	await page.mouse.move(x, first.y + first.height / 2);
	await page.mouse.down();
	await page.mouse.move(x, last.y + last.height / 2, { steps: 12 });
	await expect(all.last()).toHaveAttribute('aria-current', 'true');
	await expect(page.locator(`${rail}[data-dragging]`)).toHaveCount(1);
	// Back to the middle while still pressed: the page follows the pointer up again.
	const mid = (await all.nth(2).boundingBox())!;
	await page.mouse.move(x, mid.y + mid.height / 2, { steps: 8 });
	await expect(all.nth(2)).toHaveAttribute('aria-current', 'true');
	await page.mouse.up();
	await expect(page.locator(`${rail}[data-dragging]`)).toHaveCount(0);
	// Releasing over a tick must not fire that tick's click (it would smooth-scroll elsewhere).
	const y = await page.evaluate(() => window.scrollY);
	await page.waitForTimeout(400);
	expect(await page.evaluate(() => window.scrollY)).toBe(y);
	await expect(all.nth(2)).toHaveAttribute('aria-current', 'true');
});

test('a project page and a blog post show the rail', async ({ page }) => {
	await page.goto('/blog/status-pages');
	await expect(await ticks(page)).not.toHaveCount(0);
	await page.goto('/projects');
	await page.locator('main article a[href^="/projects/"]').first().click();
	await page.waitForURL('**/projects/*');
	await expect(await ticks(page)).not.toHaveCount(0);
});

test('the rail is hidden on a narrow screen and on lists', async ({ page }) => {
	await page.goto('/projects');
	await expect(page.locator(rail)).toHaveCount(0);
	await page.setViewportSize({ width: 800, height: 900 });
	await page.goto('/');
	await expect(page.locator(rail)).toBeHidden();
});
