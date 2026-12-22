import { readdirSync, statSync } from 'node:fs';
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

/**
 * One page per route template and locale, so ten projects cost the same as one. The largest page wins,
 * because it is the one with the most content blocks.
 */
function onePerTemplate(all: string[]): string[] {
	const picked = new Map<string, { route: string; size: number }>();
	for (const route of all) {
		const template = route.replace(/\/(projects|blog\/tag|blog)\/(?!tag\/)[^/]+\/$/, '/$1/:slug/');
		// `/404` is a plain .html file with no directory; it is alone in its template, so size 0 is fine.
		const size = statSync(join(OUT, route, 'index.html'), { throwIfNoEntry: false })?.size ?? 0;
		if (size >= (picked.get(template)?.size ?? 0)) picked.set(template, { route, size });
	}
	return Array.from(picked.values(), ({ route }) => route);
}

// CI checks every page. A local run samples them.
const all = builtRoutes().sort();
const routes = process.env.CI ? all : onePerTemplate(all);

test.describe('accessibility and runtime errors on every built page', () => {
	// No entrance fades, so axe reads final colours and not mid-animation ones. It is also less work.
	// Motion code has its own specs.
	test.use({ reducedMotion: 'reduce' });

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
