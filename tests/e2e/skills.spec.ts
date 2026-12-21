import { expect, test } from '@playwright/test';

test('home skills render as numbered rows in an inverted panel, without accent dots', async ({
	page,
}) => {
	await page.goto('/');
	const section = page.locator('section[data-section="skillsSection"]');
	const rows = section.locator('ol > li');
	// The seeded home section sets onlyFeatured, so only categories with featured skills show.
	await expect(rows).toHaveCount(3);
	await expect(rows.first().locator('p.tabular-nums')).toHaveText('01');
	await expect(rows.first().locator('ul li').filter({ hasText: 'React · 6y' })).toHaveCount(1);
	await expect(section.locator('[class*="bg-accent"]')).toHaveCount(0);
	// Brand skills get a decorative glyph; skills without one (e.g. "LLM integration") stay plain.
	await expect(
		rows.first().locator('ul li').filter({ hasText: 'React' }).locator('svg[aria-hidden="true"]'),
	).toHaveCount(1);
});

test('Indonesian about page renders every skill category as a row', async ({ page }) => {
	await page.goto('/id/about');
	await expect(page.locator('section[data-section="skillsSection"] ol > li')).toHaveCount(5);
});
