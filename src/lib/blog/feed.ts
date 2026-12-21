import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getUi, localePath, t, type Locale } from '../i18n/index.ts';
import { loadPosts, loadSiteSettings } from '../sanity/loaders.ts';

/** One locale's feed: its published posts, newest first, linked to the localized post URLs. */
export async function buildFeed(context: APIContext, locale: Locale) {
	if (!context.site) throw new Error('PUBLIC_SITE_URL must be set to build the RSS feed.');
	const [posts, settings] = await Promise.all([loadPosts(locale), loadSiteSettings()]);
	const name = settings.name ?? '';
	const ui = getUi(locale);
	return rss({
		title: name ? `${name} · ${ui.blog.title}` : ui.blog.title,
		description: t(settings.tagline, locale).trim() || ui.blog.intro,
		site: context.site,
		// Item links match the canonical URLs, which have no trailing slash.
		trailingSlash: false,
		customData: `<language>${locale}</language>`,
		items: posts.map((post) => ({
			title: post.title,
			pubDate: new Date(post.publishedAt),
			description: post.excerpt ?? undefined,
			link: localePath(`/blog/${post.slug}`, locale),
		})),
	});
}
