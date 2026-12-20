// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import react from '@astrojs/react';
import sanity from '@sanity/astro';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

const env = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');
const projectId = env.PUBLIC_SANITY_PROJECT_ID;
if (!projectId) throw new Error('PUBLIC_SANITY_PROJECT_ID is required');

export default defineConfig({
	site: env.PUBLIC_SITE_URL,
	output: 'static',
	// Vercel sets VERCEL=1 on its builds. Local and e2e builds skip the insights script.
	adapter: vercel({ webAnalytics: { enabled: process.env.VERCEL === '1' } }),
	i18n: {
		defaultLocale: 'en',
		locales: ['en', 'id'],
		routing: { prefixDefaultLocale: false },
	},
	integrations: [
		sanity({
			projectId,
			dataset: env.PUBLIC_SANITY_DATASET || 'development',
			useCdn: false,
			studioBasePath: '/studio',
			studioRouterHistory: 'hash',
		}),
		react(),
		sitemap({
			i18n: { defaultLocale: 'en', locales: { en: 'en', id: 'id' } },
			filter: (url) => !url.includes('/studio'),
		}),
	],
	vite: { plugins: [tailwindcss()] },
	prefetch: { prefetchAll: false },
});
