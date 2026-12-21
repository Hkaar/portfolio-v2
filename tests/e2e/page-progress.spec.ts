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
