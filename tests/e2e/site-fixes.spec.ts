import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.describe('navbar and about', () => {
	for (const path of ['/', '/id/']) {
		test(`header has no resume link on ${path}`, async ({ page }) => {
			await page.goto(path);
			await expect(page.locator('header a[href$="/resume"]')).toHaveCount(0);
		});
	}

	test('about page has a Resume action', async ({ page }) => {
		await page.goto('/about');
		const link = page.locator('main a[href="/resume"]');
		await expect(link).toBeVisible();
		await expect(link).toContainText('Resume');
	});
});

test('theme toggle swaps its icon and flips the state', async ({ page }) => {
	await page.goto('/');
	const toggle = page.locator('[data-theme-toggle]:visible');
	const icon = toggle.locator('svg:visible');
	await expect(icon).toHaveCount(1);
	const before = await icon.getAttribute('class');
	const pressed = await toggle.getAttribute('aria-pressed');
	await toggle.click();
	await expect(toggle).not.toHaveAttribute('aria-pressed', pressed as string);
	await expect(icon).toHaveCount(1);
	expect(await icon.getAttribute('class')).not.toBe(before);
});

test.describe('page margins', () => {
	test.use({ viewport: { width: 1280, height: 800 } });
	for (const path of ['/about', '/contact', '/id/about', '/id/contact']) {
		test(`${path} content keeps side margins`, async ({ page }) => {
			await page.goto(path);
			const blocks = page.locator('main > section, main > div');
			const count = await blocks.count();
			expect(count).toBeGreaterThan(0);
			for (let i = 0; i < count; i += 1) {
				// The block may span the viewport and pad itself, so measure the content box.
				const inset = await blocks.nth(i).evaluate((el) => {
					const rect = el.getBoundingClientRect();
					const style = getComputedStyle(el);
					return {
						left: rect.left + parseFloat(style.paddingLeft),
						right: window.innerWidth - (rect.right - parseFloat(style.paddingRight)),
					};
				});
				expect(inset.left).toBeGreaterThanOrEqual(16);
				expect(inset.right).toBeGreaterThanOrEqual(16);
			}
		});
	}
});

/** The dropdown hangs under its button, inside the screen, and does not move the list. */
async function expectDropdown(page: Page, id: string) {
	const button = page.locator(`button[popovertarget="${id}"]`);
	const panel = page.locator(`#${id}`);
	const list = page.locator('main article:visible').first();
	await expect(panel).toBeHidden();
	const before = await list.boundingBox();

	await button.click();
	await expect(panel).toBeVisible();
	expect((await list.boundingBox())?.y).toBe(before?.y);
	const buttonBox = (await button.boundingBox())!;
	const box = (await panel.boundingBox())!;
	expect(box.y).toBeGreaterThanOrEqual(buttonBox.y + buttonBox.height);
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(Math.abs(box.x + box.width - (buttonBox.x + buttonBox.width))).toBeLessThanOrEqual(1);

	// Axe on the built pages sees the closed state only.
	await expect(panel).toHaveCSS('opacity', '1');
	const { violations } = await new AxeBuilder({ page }).include(`#${id}`).analyze();
	expect(violations.map((violation) => violation.id)).toEqual([]);

	await page.keyboard.press('Escape');
	await expect(panel).toBeHidden();
	await expect(button).toBeFocused();
	await button.click();
	await page.locator('h1').click();
	await expect(panel).toBeHidden();
}

for (const width of [375, 1280]) {
	for (const [path, id] of [
		['/projects', 'project-filters'],
		['/blog', 'post-filters'],
		['/blog/tag/design', 'post-filters'],
	] as const) {
		test(`${path}: filters open in a dropdown at ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			await page.goto(path);
			await expectDropdown(page, id);
		});
	}
}

test('projects: a filter in the URL shows as a badge and can be reset', async ({ page }) => {
	await page.goto('/projects?type=client');
	const button = page.locator('button[popovertarget="project-filters"]');
	await expect(button).toHaveText('Filters1');
	await expect(page.locator('#project-filters')).toBeHidden();

	await button.click();
	await page.getByRole('radio', { name: 'All' }).first().click();
	await expect(button).toHaveText('Filters');
	await expect(page.locator('#project-filters')).toBeVisible();
	await expect(page.locator('main article')).toHaveCount(4);
	expect(page.url()).not.toContain('type=');
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('the blog tag filter still opens and navigates', async ({ page }) => {
		await page.goto('/blog');
		await page.locator('button[popovertarget="post-filters"]').click();
		await page.locator('#post-filters a[href="/blog/tag/design"]').click();
		await expect(page).toHaveURL(/\/blog\/tag\/design$/);
	});
});

test('projects: search narrows the list', async ({ page }) => {
	await page.goto('/projects');
	// client:visible islands render the input on the server; filling before hydration would be reset.
	await page.locator('astro-island:not([ssr])').first().waitFor({ state: 'attached' });
	const search = page.locator('input[type=search]');
	await search.fill('northwind');
	await expect(page.locator('main article')).toHaveCount(1);
	expect(page.url()).toContain('q=northwind');

	await search.fill('');
	await expect(page.locator('main article')).toHaveCount(4);
});

test('blog: search narrows the list', async ({ page }) => {
	await page.goto('/blog');
	const search = page.locator('input[type=search]');
	await search.fill('type');
	await expect(page.locator('main article:visible')).toHaveCount(1);
	await expect(page.locator('[data-post-count]')).toContainText('1 of 2');

	await search.fill('');
	await expect(page.locator('main article:visible')).toHaveCount(2);
});
