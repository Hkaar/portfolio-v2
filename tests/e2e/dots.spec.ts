import { expect, test, type Page } from '@playwright/test';

/** True once the canvas has at least one painted pixel. */
const painted = (page: Page, selector: string) =>
	page.locator(selector).evaluate((canvas: HTMLCanvasElement) => {
		if (!canvas.width) return false;
		const pixels = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data;
		return !!pixels && pixels.some((value, index) => index % 4 === 3 && value > 0);
	});

test.describe('dot effects on the home page', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
	});

	test('the hero dots draw at the top and beside the bio', async ({ page }) => {
		const hero = 'canvas[data-dots="hero"]';
		await expect.poll(() => painted(page, hero)).toBe(true);
		await page
			.locator('[data-section="aboutSection"]')
			.evaluate((el) => el.scrollIntoView({ block: 'center' }));
		await expect.poll(() => painted(page, hero)).toBe(true);
	});

	test('the dragon passes in front of the media but below the showreel button', async ({
		page,
	}) => {
		const front = '[data-hero-media] canvas[data-dots="hero-front"]';
		await expect.poll(() => painted(page, front)).toBe(true);
		const onTop = await page.locator('[data-showreel]').evaluate((button) => {
			const { left, top, width, height } = button.getBoundingClientRect();
			return button.contains(document.elementFromPoint(left + width / 2, top + height / 2));
		});
		expect(onTop).toBe(true);
	});

	test('high contrast hides both hero canvases', async ({ page }) => {
		const canvases = page.locator('canvas[data-dots^="hero"]');
		await expect(canvases).toHaveCount(2);
		await page.locator('html').evaluate((html) => html.setAttribute('data-a11y-contrast', 'on'));
		for (const canvas of await canvases.all()) await expect(canvas).toHaveCSS('display', 'none');
	});

	test('the footer name turns into dots', async ({ page }) => {
		const mark = page.locator('[data-footer-dots]');
		await mark.scrollIntoViewIfNeeded();
		await expect(mark).toHaveAttribute('data-dots-ready', '');
		await expect(mark).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
		await expect.poll(() => painted(page, 'canvas[data-dots="footer"]')).toBe(true);
	});

	test('the CTA panel shows a magnetic grid in place of the trail', async ({ page }) => {
		const panel = page.locator('.cta-panel');
		await panel.scrollIntoViewIfNeeded();
		await panel.hover();
		await expect.poll(() => painted(page, 'canvas[data-dots="grid"]')).toBe(true);
		await expect(panel.locator('canvas[data-trail]')).toHaveCount(0);
	});
});

test.describe('holiday dots', () => {
	const hero = 'canvas[data-dots="hero"]';

	test('a preview changes the hero shape and the footer burst', async ({ page }) => {
		await page.goto('/?holiday=christmas');
		await expect(page.locator(hero)).toHaveAttribute('data-holiday', 'christmas');
		await expect(page.locator('canvas[data-dots="hero-front"]')).toHaveCount(0);
		await expect.poll(() => painted(page, hero)).toBe(true);

		const footer = 'canvas[data-dots="footer"]';
		await page.locator(footer).scrollIntoViewIfNeeded();
		await expect(page.locator('[data-footer-dots]')).toHaveAttribute('data-dots-ready', '');
		await page.locator(footer).click();
		await expect.poll(() => painted(page, footer)).toBe(true);
		await expect(page.locator('[data-footer-dots]')).toHaveAttribute('data-dots-ready', '');
	});

	test('an unknown preview value does nothing', async ({ page }) => {
		// A date in the past, so no holiday from the CMS can be active.
		await page.clock.setFixedTime(new Date(2000, 0, 1, 12));
		await page.goto('/?holiday=nope');
		await expect(page.locator(hero)).toBeAttached();
		await expect(page.locator(hero)).not.toHaveAttribute('data-holiday');
	});

	for (const [name, day, expected] of [
		['during', 1, 'eid'],
		['after', 3, null],
	] as const) {
		test(`the CMS dates decide the shape ${name} the period`, async ({ page }) => {
			await page.route('/', async (route) => {
				const response = await route.fetch();
				const periods = '[{"holiday":"eid","startDate":"2030-01-01","endDate":"2030-01-02"}]';
				// The first of two equal attributes wins, so this replaces any dates from the dataset.
				const body = (await response.text()).replace('<html ', `<html data-holidays='${periods}' `);
				await route.fulfill({ response, body });
			});
			// A fixed clock can stop the animation, so check only the attribute.
			await page.clock.setFixedTime(new Date(2030, 0, day, 12));
			await page.goto('/');
			await expect(page.locator(hero)).toBeAttached();
			if (expected) await expect(page.locator(hero)).toHaveAttribute('data-holiday', expected);
			else await expect(page.locator(hero)).not.toHaveAttribute('data-holiday');
		});
	}
});

test.describe('canvas quality', () => {
	test.use({ deviceScaleFactor: 2 });
	const hero = 'canvas[data-dots="hero"]';
	const scale = (page: Page) =>
		page.locator(hero).evaluate((canvas: HTMLCanvasElement) => canvas.width / canvas.clientWidth);

	for (const [level, expected] of [
		['high', 2],
		['low', 1],
	] as const) {
		test(`the ${level} level draws at scale ${expected}`, async ({ page }) => {
			await page.goto(`/?quality=${level}`);
			await expect.poll(() => painted(page, hero)).toBe(true);
			expect(await scale(page)).toBeCloseTo(expected, 1);
		});
	}

	test('the level stays after client-side navigation', async ({ page }) => {
		await page.goto('/?quality=low');
		await expect(page.locator('html')).toHaveAttribute('data-quality', 'low');
		await page.locator('header a[href="/projects"]:visible').first().click();
		await expect(page).toHaveURL(/\/projects$/);
		await expect(page.locator('html')).toHaveAttribute('data-quality', 'low');
	});

	test('a low frame rate lowers the level while the page is open', async ({ page }) => {
		// Every frame takes at least 40 ms, like on a slow device.
		await page.addInitScript(() => {
			const slow = () => {
				const end = performance.now() + 40;
				while (performance.now() < end);
				requestAnimationFrame(slow);
			};
			requestAnimationFrame(slow);
		});
		await page.goto('/');
		await expect.poll(() => scale(page), { timeout: 15_000 }).toBeCloseTo(1, 1);
		await expect.poll(() => painted(page, hero)).toBe(true);
	});
});

test.describe('hero dots on a phone', () => {
	test.use({
		viewport: { width: 412, height: 839 },
		deviceScaleFactor: 2.625,
		isMobile: true,
		hasTouch: true,
	});

	test('no dots draw behind the bio text', async ({ page }) => {
		const hero = 'canvas[data-dots="hero"]';
		await page.goto('/');
		await expect.poll(() => painted(page, hero)).toBe(true);
		await page
			.locator('[data-section="aboutSection"]')
			.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
		await expect.poll(() => painted(page, hero)).toBe(false);
		// Still empty after more frames, so it was not a gap between two of them.
		await page.waitForTimeout(500);
		expect(await painted(page, hero)).toBe(false);
	});

	test('the canvas stays light and scrolls with the page', async ({ page }) => {
		const hero = 'canvas[data-dots="hero"]';
		await page.goto('/');
		await expect.poll(() => painted(page, hero)).toBe(true);

		const { scale, moved } = await page.locator(hero).evaluate((canvas: HTMLCanvasElement) => {
			// No frame runs inside this callback, so only the browser itself can move the canvas.
			const before = canvas.getBoundingClientRect().top;
			window.scrollBy({ top: 100, behavior: 'instant' });
			return {
				scale: canvas.width / canvas.clientWidth,
				moved: before - canvas.getBoundingClientRect().top,
			};
		});
		expect(scale).toBeCloseTo(1.5, 1);
		expect(moved).toBeCloseTo(100, 0);
	});
});
