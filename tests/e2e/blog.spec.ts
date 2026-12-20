import { expect, test } from '@playwright/test';

// Seed: two posts per language (status-pages, type-scale). Tags: status-pages → design, frontend;
// type-scale → frontend, process.

test.describe('blog', () => {
	test('/blog lists the two English posts', async ({ page }) => {
		const response = await page.goto('/blog');
		expect(response?.status()).toBe(200);
		await expect(page.locator('main article')).toHaveCount(2);
		await expect(page.locator('main h1')).toContainText('Blog');
	});

	test('/id/blog lists only Indonesian posts', async ({ page }) => {
		const response = await page.goto('/id/blog');
		expect(response?.status()).toBe(200);
		await expect(page.locator('html')).toHaveAttribute('lang', 'id');
		await expect(page.locator('main article')).toHaveCount(2);
		await expect(page.locator('main')).toContainText('Merancang halaman status');
		await expect(page.locator('main')).not.toContainText('Designing status pages');
	});

	test('tag page lists only posts with that tag', async ({ page }) => {
		const response = await page.goto('/blog/tag/design');
		expect(response?.status()).toBe(200);
		await expect(page.locator('main article')).toHaveCount(1);
		await expect(page.locator('main article h2')).toContainText('Designing status pages');
	});

	test('tag page for a tag shared by both posts lists both', async ({ page }) => {
		await page.goto('/blog/tag/frontend');
		await expect(page.locator('main article')).toHaveCount(2);
	});

	test('post page links to the translated slug in the language switch', async ({ page }) => {
		const response = await page.goto('/blog/status-pages');
		expect(response?.status()).toBe(200);
		await expect(page.locator('h1')).toContainText('Designing status pages');
		await expect(page.locator('nav a[hreflang="id"]')).toHaveAttribute(
			'href',
			'/id/blog/status-pages',
		);
	});

	test('Indonesian post page links back to the English slug', async ({ page }) => {
		await page.goto('/id/blog/type-scale');
		await expect(page.locator('h1')).toContainText('Catatan tentang skala tipografi');
		await expect(page.locator('nav a[hreflang="en"]')).toHaveAttribute('href', '/blog/type-scale');
	});

	test('post page shows reading time and tag links', async ({ page }) => {
		await page.goto('/blog/type-scale');
		await expect(page.locator('main')).toContainText('min read');
		await expect(page.locator('main a[href="/blog/tag/frontend"]')).toHaveCount(1);
	});

	test('RSS feeds list the two posts of their language', async ({ request }) => {
		for (const path of ['/rss.xml', '/id/rss.xml']) {
			const response = await request.get(path);
			expect(response.status()).toBe(200);
			const xml = await response.text();
			expect(xml.match(/<item>/g)?.length).toBe(2);
		}
		const en = await (await request.get('/rss.xml')).text();
		expect(en).toContain('<language>en</language>');
		expect(en).toContain('/blog/status-pages');
		const id = await (await request.get('/id/rss.xml')).text();
		expect(id).toContain('<language>id</language>');
		expect(id).toContain('/id/blog/status-pages');
	});

	test('every blog page has the RSS alternate link', async ({ page }) => {
		await page.goto('/blog');
		await expect(page.locator('link[type="application/rss+xml"]')).toHaveAttribute(
			'href',
			'/rss.xml',
		);
		await page.goto('/id/blog');
		await expect(page.locator('link[type="application/rss+xml"]')).toHaveAttribute(
			'href',
			'/id/rss.xml',
		);
	});
});
