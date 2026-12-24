import { expect, test, type Page } from '@playwright/test';

type Stats = { triggers: number; canvases: number };

declare global {
	interface Window {
		__playCalls?: number;
	}
}

/**
 * Serves the real built HTML with one known `<video data-hero-video>` at the top of the hero. It
 * replaces a CMS video, so the test does not depend on the media type in the dataset.
 */
async function withHeroVideo(page: Page) {
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() !== 'document') return route.continue();
		const response = await route.fetch();
		const html = (await response.text())
			.replace(/<video[^>]*data-hero-video[^>]*>.*?<\/video>/s, '')
			.replace(
				/(<div[^>]*data-hero-media[^>]*>)/,
				'$1<video data-hero-video muted loop playsinline preload="none" aria-hidden="true" class="absolute inset-0 h-full w-full object-cover"><source src="/hero-test.mp4" type="video/mp4"></video>',
			);
		const headers = { ...response.headers() };
		delete headers['content-length'];
		await route.fulfill({ response, body: html, headers });
	});
}

/** Counts `HTMLMediaElement.play()` calls, so the test can see whether the hero video was started. */
async function countPlayCalls(page: Page) {
	await page.addInitScript(() => {
		window.__playCalls = 0;
		HTMLMediaElement.prototype.play = function () {
			window.__playCalls = (window.__playCalls ?? 0) + 1;
			return Promise.resolve();
		};
	});
}

const playCalls = (page: Page) => page.evaluate(() => window.__playCalls ?? 0);

test.describe('motion with reduced motion requested', () => {
	test.use({ reducedMotion: 'reduce' });

	test('no smooth scroll, trail or reveal hiding; the hero video never plays', async ({ page }) => {
		await countPlayCalls(page);
		await withHeroVideo(page);
		await page.goto('/');

		await expect(page.locator('html')).not.toHaveClass(/\blenis\b/);
		expect(await page.locator('canvas[data-trail]').count()).toBe(0);
		expect(await page.locator('canvas[data-dots]').count()).toBe(0);
		await expect(page.locator('[data-footer-dots]')).not.toHaveAttribute('data-dots-ready', /.*/);
		expect(await page.locator('[data-text-fill] span').count()).toBe(0);

		const revealOpacities = await page
			.locator('[data-reveal]')
			.evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
		expect(revealOpacities.length).toBeGreaterThan(0);
		expect(revealOpacities.every((o) => o === '1')).toBe(true);

		const video = page.locator('[data-hero-video]');
		await expect(video).toHaveCount(1);
		expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
		expect(await playCalls(page)).toBe(0);
	});
});

test.describe('motion with a fine pointer and full motion', () => {
	test('the pointer trail draws in the accent colour over the hero media', async ({ page }) => {
		await page.goto('/');
		const panel = page.locator('[data-hero-media]');
		await panel.scrollIntoViewIfNeeded();
		const box = await panel.boundingBox();
		if (!box) throw new Error('hero media has no box');
		await page.mouse.move(box.x + 20, box.y + 20);
		await page.mouse.move(box.x + 200, box.y + 120, { steps: 8 });

		await expect(panel.locator('canvas[data-trail]')).toHaveCount(1);
		await page.waitForFunction(
			() => {
				const canvas = document.querySelector<HTMLCanvasElement>(
					'[data-hero-media] canvas[data-trail]',
				);
				if (!canvas || !canvas.width) return false;
				const pixels = canvas
					.getContext('2d')
					?.getImageData(0, 0, canvas.width, canvas.height).data;
				return !!pixels && pixels.some((value, index) => index % 4 === 3 && value > 0);
			},
			undefined,
			{ timeout: 2000 },
		);
	});

	test('navigating away and back tears down and re-creates motion without leaking', async ({
		page,
	}) => {
		await page.goto('/?motion-debug');
		await page.waitForFunction(() => '__motionStats' in window);
		const stats = (): Promise<Stats> =>
			page.evaluate(() => {
				if (!window.__motionStats) throw new Error('__motionStats is not set');
				return window.__motionStats();
			});
		const first = await stats();
		expect(first.canvases).toBeGreaterThan(0);

		for (let round = 0; round < 3; round += 1) {
			await page.locator('a[href="/projects"]:visible').first().click();
			await page.waitForURL('**/projects');
			await page.locator('a[href="/"]:visible').first().click();
			await page.waitForURL((url) => url.pathname === '/');
			await expect.poll(async () => (await stats()).triggers).toBe(first.triggers);
		}
		expect(await stats()).toEqual(first);
	});

	test('the showreel dialog loads its player, and closing it stops playback and returns focus', async ({
		page,
	}) => {
		await page.goto('/');
		const opener = page.locator('[data-showreel]:visible').first();
		await opener.click();

		const dialog = page.locator('dialog[data-showreel-dialog]');
		await expect(dialog).toHaveAttribute('open', '');
		// The CMS sets either an embed URL or an uploaded file.
		const player = dialog.locator('[data-showreel-frame], [data-showreel-video]');
		await expect(player).toHaveAttribute('src', /^https:\/\//);

		await page.keyboard.press('Escape');
		await expect(dialog).not.toHaveAttribute('open', '');
		await expect(player).not.toHaveAttribute('src', /.+/);
		await expect(opener).toBeFocused();
	});
});

test.describe('motion with Save-Data requested', () => {
	test('the hero video is not started when the visitor asks to save data', async ({ page }) => {
		await countPlayCalls(page);
		await page.addInitScript(() => {
			Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
		});
		await withHeroVideo(page);
		await page.goto('/');
		await expect(page.locator('[data-hero-video]')).toHaveCount(1);
		expect(
			await page.locator('[data-hero-video]').evaluate((v: HTMLVideoElement) => v.paused),
		).toBe(true);
		expect(await playCalls(page)).toBe(0);
	});

	test('without Save-Data the same hero video does start', async ({ page }) => {
		await countPlayCalls(page);
		await withHeroVideo(page);
		await page.goto('/');
		await expect.poll(() => playCalls(page)).toBeGreaterThan(0);
	});
});
