import { defineConfig, devices } from '@playwright/test';

const port = 4173;

export default defineConfig({
	testDir: 'tests/e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	// Each worker is a whole Chromium. Locally, cap them so the machine stays usable.
	...(process.env.CI ? {} : { workers: 4 }),
	reporter: 'list',
	use: {
		baseURL: `http://localhost:${port}`,
		// Recording every test just to discard the passing ones is costly. Use `--trace on` to debug locally.
		trace: 'on-first-retry',
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	webServer: {
		command: 'node scripts/serve-dist.mjs',
		url: `http://localhost:${port}`,
		env: { PORT: String(port) },
		reuseExistingServer: !process.env.CI,
	},
});
