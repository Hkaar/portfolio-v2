import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const OUT = join(process.cwd(), '.vercel/output/static');

/**
 * Every page in the production build, as a URL path ("/", "/projects/<slug>", "/id/blog", "/404").
 * Derived from the output so slugs are never hardcoded. The Studio is a client app and is skipped.
 */
function builtRoutes(dir = OUT, base = ''): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		if (entry.isDirectory()) {
			return entry.name === 'studio' || entry.name === '_astro'
				? []
				: builtRoutes(join(dir, entry.name), `${base}/${entry.name}`);
		}
		if (entry.name === 'index.html') return [`${base}/`];
		if (entry.name.endsWith('.html')) return [`${base}/${entry.name.slice(0, -5)}`];
		return [];
	});
}

const routes = builtRoutes().sort();

test.describe('accessibility and runtime errors on every built page', () => {
	test('the build has pages in both locales', () => {
		expect(routes).toContain('/');
		expect(routes).toContain('/id/');
		expect(routes.some((route) => route.startsWith('/projects/'))).toBe(true);
		expect(routes.some((route) => route.startsWith('/id/projects/'))).toBe(true);
	});

	for (const route of routes) {
		test(`${route} has no serious or critical axe violations and no console errors`, async ({
			page,
		}) => {
			const problems: string[] = [];
			page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
			page.on('console', (message) => {
				if (message.type() === 'error') problems.push(`console: ${message.text()}`);
			});

			const response = await page.goto(route);
			if (!route.endsWith('/404')) expect(response?.status()).toBe(200);

			// The hero intro fades text in; axe reads mid-fade colours, so wait until it has finished.
			// Before the script runs the elements are CSS-hidden with opacity 1, so visibility must be checked too.
			await page.waitForFunction(() =>
				[...document.querySelectorAll('[data-hero-intro]')].every((el) => {
					const style = getComputedStyle(el);
					return style.opacity === '1' && style.visibility === 'visible';
				}),
			);
			const results = await new AxeBuilder({ page }).analyze();
			const blocking = results.violations
				.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
				.map(
					(violation) => `${violation.id} (${violation.impact}): ${violation.nodes.length} node(s)`,
				);

			expect(blocking).toEqual([]);
			expect(problems).toEqual([]);
		});
	}
});
