import { expect, test } from '@playwright/test';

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

test('projects: search narrows the list and the filter panel toggles', async ({ page }) => {
	await page.goto('/projects');
	// client:visible islands render the input on the server; filling before hydration would be reset.
	await page.locator('astro-island:not([ssr])').first().waitFor({ state: 'attached' });
	const search = page.locator('input[type=search]');
	await search.fill('northwind');
	await expect(page.locator('main article')).toHaveCount(1);
	expect(page.url()).toContain('q=northwind');

	const panel = page.locator('#project-filters');
	await expect(panel).toBeHidden();
	await page.getByRole('button', { name: /Filters/ }).click();
	await expect(panel).toBeVisible();

	await search.fill('');
	await expect(page.locator('main article')).toHaveCount(4);
});

test('blog: search narrows the list and the filter panel toggles', async ({ page }) => {
	await page.goto('/blog');
	const search = page.locator('input[type=search]');
	await search.fill('type');
	await expect(page.locator('main article:visible')).toHaveCount(1);
	await expect(page.locator('[data-post-count]')).toContainText('1 of 2');

	await search.fill('');
	await expect(page.locator('main article:visible')).toHaveCount(2);

	const panel = page.locator('#post-filters');
	await expect(panel).toBeHidden();
	await page.getByRole('button', { name: 'Filters' }).click();
	await expect(panel).toBeVisible();
});
