import { expect, test, type Page } from '@playwright/test';

const phone = { width: 375, height: 812 };
const button = '[data-menu-button]';
const panel = '[data-menu-panel]';

async function openMenuOnPhone(page: Page) {
	await page.setViewportSize(phone);
	await page.goto('/');
	await page.locator(button).click();
	await expect(page.locator(panel)).toBeVisible();
}

test('the menu opens as a full-height panel under the header', async ({ page }) => {
	await openMenuOnPhone(page);

	const box = await page.locator(panel).boundingBox();
	expect(Math.abs((box?.y ?? 0) - 64)).toBeLessThanOrEqual(1);
	expect(box?.height ?? 0).toBeGreaterThanOrEqual(740);
	for (const link of await page.locator(`${panel} a`).all()) await expect(link).toBeVisible();
	expect(await page.locator(`${panel} a`).count()).toBe(4);

	const coversPage = await page.evaluate(
		() => document.elementFromPoint(187, 400)?.closest('[data-menu-panel]') !== null,
	);
	expect(coversPage).toBe(true);
	await expect(page.locator('html')).toHaveClass(/overflow-hidden/);

	await page.keyboard.press('Escape');
	await expect(page.locator(panel)).toBeHidden();
	await expect(page.locator('html')).not.toHaveClass(/overflow-hidden/);
	await expect(page.locator(button)).toBeFocused();
});

test('the hamburger bars turn into an X while open and the links fade in', async ({ page }) => {
	await page.setViewportSize(phone);
	await page.goto('/');
	const bars = page.locator(`${button} > span > span`);
	await expect(bars.first()).toHaveCSS('rotate', 'none');

	await page.locator(button).click();
	await expect(bars.first()).toHaveCSS('rotate', '45deg');
	await expect(bars.last()).toHaveCSS('rotate', '-45deg');
	await expect(page.locator(`${panel} a`).last()).toHaveCSS('opacity', '1');

	await page.locator(button).click();
	await expect(bars.first()).toHaveCSS('rotate', 'none');
	await expect(page.locator(panel)).toBeHidden();
});

test('the header docks to the top while the menu is open and floats again after', async ({
	page,
}) => {
	await page.setViewportSize(phone);
	await page.goto('/');
	await page.evaluate(() => window.scrollTo(0, 1200));
	const header = page.locator('[data-header]');
	const bar = page.locator('[data-header] > div:first-child');
	await expect(header).toHaveAttribute('data-floating', '');
	await page.locator(button).click();
	await expect(page.locator(panel)).toBeVisible();
	await expect(header).not.toHaveAttribute('data-floating', '');

	// The header moves with a CSS transition, so wait until the bar has settled.
	await expect.poll(async () => (await bar.boundingBox())?.y).toBe(0);
	await expect(bar).toHaveCSS('border-top-left-radius', '0px');
	// Solid, like the panel: the page must not show through the bar.
	const background = await page
		.locator(panel)
		.evaluate((el) => getComputedStyle(el).backgroundColor);
	await expect(bar).toHaveCSS('background-color', background);
	const barBox = await bar.boundingBox();
	const panelBox = await page.locator(panel).boundingBox();
	expect(Math.abs((panelBox?.y ?? 0) - (barBox?.height ?? 0))).toBeLessThanOrEqual(1);
	expect((panelBox?.y ?? 0) + (panelBox?.height ?? 0)).toBeCloseTo(phone.height, 0);

	await page.locator(button).click();
	await expect(header).toHaveAttribute('data-floating', '');
});

test('a menu link navigates and closes the panel', async ({ page }) => {
	await openMenuOnPhone(page);
	await page.locator(`${panel} a`, { hasText: 'About' }).click();
	await expect(page).toHaveURL(/\/about$/);
	await expect(page.locator(panel)).toBeHidden();
	await expect(page.locator('html')).not.toHaveClass(/overflow-hidden/);
});

test('growing past the phone breakpoint closes the menu', async ({ page }) => {
	await openMenuOnPhone(page);
	await page.setViewportSize({ width: 900, height: 812 });
	await expect(page.locator('html')).not.toHaveClass(/overflow-hidden/);
	await expect(page.locator(button)).toBeHidden();
});

test('tablet shows the desktop nav and no hamburger', async ({ page }) => {
	await page.setViewportSize({ width: 768, height: 1024 });
	await page.goto('/');
	await expect(page.locator(button)).toBeHidden();
	await expect(page.locator('header').getByRole('navigation', { name: 'Home' })).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);
});

test('the footer Contact button is not stretched on phones', async ({ page }) => {
	await page.setViewportSize(phone);
	await page.goto('/');
	const box = await page.locator('footer a[data-slot="button"][href="/contact"]').boundingBox();
	expect(box?.width ?? Infinity).toBeLessThan(200);
});
