// Captures the three hero placeholder variants in light and dark themes into docs/notes.
// Each variant needs its own build because HERO_PLACEHOLDER is a build-time constant.
// Usage: node scripts/capture-hero-placeholders.mjs
import { execSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = fileURLToPath(new URL('../', import.meta.url));
const constantPath = `${root}src/lib/heroPlaceholder.ts`;
const outDir = `${root}docs/notes/M2-hero-placeholders`;
// 4190 is on the Fetch spec's blocked-port list, so avoid it.
const PORT = 4294;
const VARIANTS = ['aurora', 'grid', 'mesh'];
const THEMES = ['light', 'dark'];

const original = readFileSync(constantPath, 'utf8');
const setVariant = (name) =>
	writeFileSync(
		constantPath,
		original.replace(
			/HERO_PLACEHOLDER: [^=]+= '[a-z]+'/,
			`HERO_PLACEHOLDER: 'aurora' | 'grid' | 'mesh' = '${name}'`,
		),
	);

async function waitForServer(url) {
	for (let i = 0; i < 60; i++) {
		try {
			const res = await fetch(url);
			if (res.ok) return;
		} catch {
			// server not up yet
		}
		await new Promise((r) => setTimeout(r, 250));
	}
	throw new Error(`server did not start at ${url}`);
}

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
try {
	for (const variant of VARIANTS) {
		setVariant(variant);
		execSync('npm run build', { cwd: root, stdio: 'inherit' });
		const server = spawn('node', ['scripts/serve-dist.mjs'], {
			cwd: root,
			env: { ...process.env, PORT: String(PORT) },
			stdio: 'ignore',
		});
		try {
			await waitForServer(`http://127.0.0.1:${PORT}/`);
			for (const theme of THEMES) {
				const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
				await context.addInitScript((mode) => localStorage.setItem('theme', mode), theme);
				const page = await context.newPage();
				await page.goto(`http://127.0.0.1:${PORT}/`);
				await page.waitForLoadState('networkidle');
				const hero = page.locator('[data-section="heroSection"]');
				await hero.screenshot({ path: `${outDir}/${variant}-${theme}.png` });
				await context.close();
			}
		} finally {
			server.kill();
		}
	}
} finally {
	await browser.close();
	writeFileSync(constantPath, original);
}
console.log(`captured ${VARIANTS.length * THEMES.length} screenshots into ${outDir}`);
