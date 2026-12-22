import { setTimeout as sleep } from 'node:timers/promises';
import { expect, test, type Page } from '@playwright/test';

/** Replaces Turnstile and the endpoint, fills in the form and sends it. `requests` counts the sends. */
async function sendMessage(page: Page, status: number, body: object, delayMs = 0) {
	const requests: string[] = [];
	await page.route('**/turnstile/v0/api.js*', (route) =>
		route.fulfill({
			contentType: 'text/javascript',
			// Like the real widget, a reset issues a new token.
			body: "window.turnstile={render:function(el,o){window.issue=function(){setTimeout(function(){o.callback('tok')},0)};window.issue();return 'w1'},reset:function(){window.issue()}};",
		}),
	);
	await page.route('**/api/contact', async (route) => {
		requests.push(route.request().url());
		await sleep(delayMs);
		await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
	});
	await page.goto('/contact');
	const form = page.locator('form[novalidate]');
	await form.scrollIntoViewIfNeeded();
	await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
	await form.locator('input[name="name"]').fill('Test');
	await form.locator('input[name="email"]').fill('test@example.com');
	await form.locator('textarea[name="message"]').fill('x'.repeat(120));
	await form.locator('button[type="submit"]').click();
	return { form, requests };
}

for (const [path, heading] of [
	['/contact', "Let's connect"],
	['/id/contact', 'Ayo terhubung'],
] as const) {
	test(`heading is a left-aligned h1 on ${path}`, async ({ page }) => {
		await page.goto(path);
		const h1 = page.locator('h1');
		await expect(h1).toHaveCount(1);
		await expect(h1).toHaveText(heading);
		await expect(page.locator('[data-marquee]')).toHaveCount(0);
		// The old centered heading started near x=380 at this viewport.
		const left = await h1.evaluate((el) => {
			const range = document.createRange();
			range.selectNodeContents(el);
			return range.getBoundingClientRect().left;
		});
		expect(left).toBeLessThan(40);
	});
}

test('direct-contact cards show email and availability', async ({ page }) => {
	await page.goto('/contact');
	const main = page.locator('main');
	await expect(main.locator('a[href="mailto:hello@example.com"]').first()).toBeVisible();
	await expect(main.getByRole('heading', { level: 2, name: 'Email' })).toBeVisible();
	await expect(main.getByText('Open to work')).toBeVisible();
});

test('empty submit shows three errors and focuses Name', async ({ page }) => {
	await page.goto('/contact');
	const form = page.locator('form[novalidate]');
	await form.scrollIntoViewIfNeeded();
	// The island is client:visible. A click before hydration would submit natively and reload.
	await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
	await form.locator('button[type="submit"]').click();
	await expect(
		form.locator('input[aria-invalid="true"], textarea[aria-invalid="true"]'),
	).toHaveCount(3);
	await expect(form.locator('p.text-destructive').first()).toBeVisible();
	await expect(page.locator('input[name="name"]')).toBeFocused();
});

test('the send button shows a spinner while sending', async ({ page }) => {
	const { form } = await sendMessage(page, 200, { ok: true }, 1500);
	await expect(form.locator('svg[data-spinner]')).toBeVisible();
	await expect(form).toHaveAttribute('aria-busy', 'true');
	await expect(form.locator('svg[data-spinner]')).toHaveCount(0);
	await expect(form.locator('[role="status"]')).toBeVisible();
});

for (const [error, message] of [
	['server', 'Something went wrong.'],
	['verification', 'Complete the verification'],
] as const) {
	test(`a ${error} failure shows a toast and keeps the message`, async ({ page }) => {
		const { form, requests } = await sendMessage(page, error === 'server' ? 500 : 400, {
			ok: false,
			error,
		});
		const toast = page.locator('[data-sonner-toast]');
		await expect(toast).toContainText(message);
		await expect(form.locator('textarea[name="message"]')).toHaveValue('x'.repeat(120));
		await toast.getByRole('button', { name: 'Dismiss' }).click();
		await expect(toast).toHaveCount(0);
		expect(requests).toHaveLength(1);
	});
}

test.describe('narrow phone', () => {
	test.use({ viewport: { width: 390, height: 900 } });

	test('page does not scroll sideways', async ({ page }) => {
		await page.goto('/contact');
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			await page.evaluate(() => window.innerWidth),
		);
	});
});

test.describe('reduced motion on a narrow screen', () => {
	test.use({ reducedMotion: 'reduce', viewport: { width: 320, height: 700 } });

	test('heading fits inside the viewport', async ({ page }) => {
		await page.goto('/id/contact');
		const box = await page.locator('h1').boundingBox();
		expect(box?.x).toBeGreaterThanOrEqual(0);
		expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
	});
});
