// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import react from '@astrojs/react';
import sanity from '@sanity/astro';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import { createClient } from '@sanity/client';
import { API_VERSION } from './src/lib/sanity/apiVersion.ts';
import { sitemapLastmodQuery } from './src/lib/sanity/queries.ts';
import { lastmodByPath } from './src/lib/seo/sitemap.ts';

const env = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');
const projectId = env.PUBLIC_SANITY_PROJECT_ID;
if (!projectId) throw new Error('PUBLIC_SANITY_PROJECT_ID is required');
const dataset = env.PUBLIC_SANITY_DATASET || 'development';

/** @type {Promise<Map<string, string>> | undefined} */
let lastmods;
// Fetched once, on the first sitemap entry, so dev and check never call Sanity for it.
const loadLastmods = () =>
	(lastmods ??= createClient({
		projectId,
		dataset,
		apiVersion: API_VERSION,
		useCdn: false,
		perspective: 'published',
		token: env.SANITY_API_READ_TOKEN || undefined,
	})
		.fetch(sitemapLastmodQuery)
		.then(lastmodByPath));

// Pages that send `noindex` stay out of the sitemap.
const NOINDEX_PATHS = new Set(['/resume', '/id/resume']);

export default defineConfig({
	site: env.PUBLIC_SITE_URL,
	output: 'static',
	// Canonical URLs have no trailing slash. The adapter makes Vercel redirect `/about/` to `/about`.
	trailingSlash: 'never',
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
			dataset,
			useCdn: false,
			studioBasePath: '/studio',
			studioRouterHistory: 'hash',
		}),
		react(),
		sitemap({
			i18n: { defaultLocale: 'en', locales: { en: 'en', id: 'id' } },
			filter: (url) => {
				const { pathname } = new URL(url);
				return !pathname.startsWith('/studio') && !NOINDEX_PATHS.has(pathname);
			},
			serialize: async (item) => {
				const lastmod = (await loadLastmods()).get(new URL(item.url).pathname);
				return lastmod ? { ...item, lastmod } : item;
			},
		}),
	],
	vite: { plugins: [tailwindcss()] },
	prefetch: { prefetchAll: false },
});
