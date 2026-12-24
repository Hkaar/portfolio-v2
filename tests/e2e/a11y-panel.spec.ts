import { expect, test, type Page } from '@playwright/test';

const dialog = 'dialog[data-a11y-dialog]';

// The open button pops in after a delay. Wait for the entrance to end before clicking or measuring it.
async function settled(page: Page) {
	await page.waitForFunction(() =>
		document
			.querySelector('[data-a11y-open]')!
			.getAnimations()
			.every((a) => a.playState === 'finished'),
	);
}

async function openPanel(page: Page) {
	await settled(page);
	await page.locator('[data-a11y-open]').click();
	await expect(page.locator(dialog)).toBeVisible();
	// The panel slides in; wait until it rests so clicks do not land mid-transition.
	await expect(page.locator(dialog)).toHaveCSS('transform', 'none');
}

const toggle = (page: Page, key: string) => page.locator(`[data-a11y-switch="${key}"]`);

test('open button sits at the bottom right and the panel closes with Escape', async ({ page }) => {
	await page.goto('/');
	const button = page.locator('[data-a11y-open]');
	await settled(page);
	const box = await button.boundingBox();
	const viewport = page.viewportSize()!;
	expect(viewport.width - (box!.x + box!.width)).toBeLessThan(32);
	expect(viewport.height - (box!.y + box!.height)).toBeLessThan(32);

	await openPanel(page);
	await page.keyboard.press('Escape');
	await expect(page.locator(dialog)).toBeHidden();
	await expect(button).toBeFocused();
});

test('button animates in with full motion', async ({ page }) => {
	await page.goto('/');
	const button = page.locator('[data-a11y-open]');
	expect(await button.evaluate((el) => getComputedStyle(el).animationName)).toBe('a11y-fab-in');
	await settled(page);
	expect(await button.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
});

test.describe('OS reduced motion', () => {
	test.use({ reducedMotion: 'reduce' });

	test('button has no entrance animation', async ({ page }) => {
		await page.goto('/');
		expect(
			await page.locator('[data-a11y-open]').evaluate((el) => getComputedStyle(el).animationName),
		).toBe('none');
	});

	test('the panel shows motion as off and can turn it on, also after a reload', async ({
		page,
	}) => {
		const dots = page.locator('canvas[data-dots^="hero"]');
		const trail = page.locator('[data-hero-media] canvas[data-trail]');
		await page.goto('/');
		await openPanel(page);
		await expect(dots).toHaveCount(0);
		await expect(toggle(page, 'motion')).toHaveAttribute('aria-checked', 'false');
		await expect(toggle(page, 'effects')).toHaveAttribute('aria-checked', 'false');
		await expect(toggle(page, 'effects')).toBeDisabled();

		const expectOn = async () => {
			await expect(dots).toHaveCount(2);
			await expect(trail).toHaveCount(1);
			// CSS motion follows the choice too.
			expect(
				await page
					.locator('[data-a11y-open]')
					.evaluate((el) => [
						getComputedStyle(el).animationName,
						getComputedStyle(el).animationDuration,
					]),
			).toEqual(['a11y-fab-in', '0.6s']);
		};
		await toggle(page, 'motion').click();
		await expect(toggle(page, 'motion')).toHaveAttribute('aria-checked', 'true');
		await expect(toggle(page, 'effects')).toHaveAttribute('aria-checked', 'true');
		await expect(toggle(page, 'effects')).toBeEnabled();
		await expectOn();
		await page.reload();
		await expectOn();

		// Reset gives the decision back to the OS.
		await openPanel(page);
		await page.locator('[data-a11y-reset]').click();
		await expect(dots).toHaveCount(0);
		await expect(toggle(page, 'motion')).toHaveAttribute('aria-checked', 'false');
	});
});

test('motion turned off in the panel skips the entrance', async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('a11y', '{"motion":"reduced"}'));
	await page.goto('/');
	expect(
		await page.locator('[data-a11y-open]').evaluate((el) => getComputedStyle(el).animationName),
	).toBe('none');
});

test('high contrast survives a reload and client-side navigation', async ({ page }) => {
	await page.goto('/');
	await openPanel(page);
	await toggle(page, 'contrast').click();
	await expect(page.locator('html')).toHaveAttribute('data-a11y-contrast', 'on');

	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-a11y-contrast', 'on');

	await page.locator('header[data-header] nav a[href="/projects"]').click();
	await page.waitForURL('**/projects');
	await expect(page.locator('html')).toHaveAttribute('data-a11y-contrast', 'on');
});

test('text size and dyslexia font change computed styles', async ({ page }) => {
	await page.goto('/');
	await openPanel(page);
	await page.locator('input[name="a11y-text"][value="2"]').check({ force: true });
	await expect
		.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).fontSize))
		.toBe('24px');

	await toggle(page, 'font').click();
	await expect
		.poll(() => page.evaluate(() => getComputedStyle(document.body).fontFamily))
		.toContain('OpenDyslexic');
});

test('the hero name fits the screen with the dyslexia font', async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('a11y', '{"font":"dyslexic"}'));
	for (const width of [320, 1365]) {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/');
		await page.evaluate(() => document.fonts.ready);
		expect(
			await page.evaluate(() => {
				const title = document.querySelector('[data-hero-intro="title"]')!;
				return [title, document.documentElement].map((el) => el.scrollWidth - el.clientWidth);
			}),
		).toEqual([0, 0]);
	}
});

test('large text with the dyslexia font does not scroll sideways on a phone', async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('a11y', '{"font":"dyslexic","text":"2"}'));
	await page.setViewportSize({ width: 320, height: 800 });
	for (const path of ['/', '/projects/hkaar-portfolio/']) {
		await page.goto(path);
		await page.evaluate(() => document.fonts.ready);
		expect(
			await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
			),
			path,
		).toBe(0);
	}
});

test('the Animations switch stops and restarts motion without a reload', async ({ page }) => {
	await page.goto('/');
	const trail = page.locator('[data-hero-media] canvas[data-trail]');
	await expect(trail).toHaveCount(1);

	await openPanel(page);
	await toggle(page, 'motion').click();
	await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
	await expect(trail).toHaveCount(0);
	// The backdrop pseudo-element is not matched by `*`, so it needs its own rule.
	expect(
		await page.evaluate(
			(sel) => getComputedStyle(document.querySelector(sel)!, '::backdrop').transitionDuration,
			dialog,
		),
	).toMatch(/^0\.01(ms|s)|^1e-05s/);

	await toggle(page, 'motion').click();
	const cms = await page.locator('html').getAttribute('data-cms-motion');
	await expect(page.locator('html')).toHaveAttribute('data-motion', cms!);
	await expect(trail).toHaveCount(1);
});

test('turning off dot effects removes only those, live and after a reload, until reset', async ({
	page,
}) => {
	await page.goto('/');
	const dots = page.locator('canvas[data-dots]');
	const words = page.locator('[data-text-fill] span');
	const trail = page.locator('[data-hero-media] canvas[data-trail]');
	const mark = page.locator('[data-footer-dots]');
	await expect(mark).toHaveAttribute('data-dots-ready', '');

	const expectOff = async () => {
		await expect(dots).toHaveCount(0);
		await expect(words).toHaveCount(0);
		await expect(mark).not.toHaveAttribute('data-dots-ready', /.*/);
		await expect(page.locator('html')).not.toHaveAttribute('data-hero-dots', /.*/);
		// Other motion keeps running.
		await expect(trail).toHaveCount(1);
	};

	await openPanel(page);
	await expect(toggle(page, 'effects')).toHaveAttribute('aria-checked', 'true');
	await toggle(page, 'effects').click();
	await expect(toggle(page, 'effects')).toHaveAttribute('aria-checked', 'false');
	await expectOff();

	await page.reload();
	await expectOff();

	await openPanel(page);
	await page.locator('[data-a11y-reset]').click();
	await expect(mark).toHaveAttribute('data-dots-ready', '');
	await expect(dots).not.toHaveCount(0);
	await expect(words).not.toHaveCount(0);
});

test('a picked visual quality applies live, stays after a reload, and Auto removes it', async ({
	page,
}) => {
	// More than one scale step, so each level gives a different canvas size.
	await page.addInitScript(() =>
		Object.defineProperty(window, 'devicePixelRatio', { get: () => 2 }),
	);
	await page.goto('/');
	const html = page.locator('html');
	const pick = (value: string) =>
		page.locator(`input[name="a11y-quality"][value="${value}"]`).check({ force: true });
	const scale = () =>
		page
			.locator('canvas[data-dots="hero"]')
			.evaluate((canvas: HTMLCanvasElement) => canvas.width / canvas.clientWidth);

	await openPanel(page);
	await expect(page.locator('input[name="a11y-quality"][value=""]')).toBeChecked();
	await pick('low');
	await expect(html).toHaveAttribute('data-quality', 'low');
	expect(await scale()).toBeCloseTo(1, 1);
	// Up as well as down.
	await pick('high');
	await expect(html).toHaveAttribute('data-quality', 'high');
	expect(await scale()).toBeCloseTo(2, 1);
	await pick('low');

	await page.reload();
	await expect(html).toHaveAttribute('data-quality', 'low');
	await openPanel(page);
	await expect(page.locator('input[name="a11y-quality"][value="low"]')).toBeChecked();

	await pick('');
	await expect(html).not.toHaveAttribute('data-a11y-quality', /.*/);
	expect(await page.evaluate(() => localStorage.getItem('a11y'))).toBeNull();
});

test('a picked High does not drop on a slow device', async ({ page }) => {
	await page.addInitScript(() => {
		localStorage.setItem('a11y', '{"quality":"high"}');
		// Every frame takes at least 40 ms.
		const slow = () => {
			const end = performance.now() + 40;
			while (performance.now() < end);
			requestAnimationFrame(slow);
		};
		requestAnimationFrame(slow);
	});
	await page.goto('/');
	await expect(page.locator('html')).toHaveAttribute('data-quality', 'high');
	// Automatic mode would drop after about 2 seconds.
	await page.waitForTimeout(4000);
	await expect(page.locator('html')).toHaveAttribute('data-quality', 'high');
});

test('reset clears every preference and the stored value', async ({ page }) => {
	await page.goto('/');
	await openPanel(page);
	await toggle(page, 'contrast').click();
	await toggle(page, 'links').click();
	await page.locator('input[name="a11y-text"][value="1"]').check({ force: true });
	await page.locator('[data-a11y-reset]').click();

	const attrs = await page.evaluate(() =>
		[...document.documentElement.attributes]
			.map((a) => a.name)
			.filter((n) => n.startsWith('data-a11y-')),
	);
	expect(attrs).toEqual([]);
	expect(await page.evaluate(() => localStorage.getItem('a11y'))).toBeNull();
});

test('a click on empty panel space does not close the panel', async ({ page }) => {
	await page.goto('/');
	await openPanel(page);
	const box = await page.locator(dialog).boundingBox();
	// Bottom of the panel, below the last control, inside the dialog's width.
	await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height - 4);
	await expect(page.locator(dialog)).toBeVisible();
});
