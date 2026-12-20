import type { APIRoute, GetStaticPaths } from 'astro';
import { t, type Locale } from '../../../../lib/i18n/index.ts';
import { renderOgPng, type OgCard } from '../../../../lib/og.ts';
import { loadPosts, loadProjects, loadSiteSettings } from '../../../../lib/sanity/loaders.ts';
import { DARK_COLORS } from '../../../../lib/theme/defaults.ts';
import { resolveColors } from '../../../../lib/theme/theme.ts';

const LOCALES: Locale[] = ['en', 'id'];

// One card per locale for the site, and per project and post. Cards come from CMS text, so they
// are rendered at build time; `props` carries the card to the endpoint.
export const getStaticPaths: GetStaticPaths = async () => {
	const settings = await loadSiteSettings();
	const brand = settings.name ?? '';
	const colors = resolveColors(settings.theme?.dark, DARK_COLORS);
	const paths: { params: Record<string, string>; props: { card: OgCard } }[] = [];

	const projects = await loadProjects();
	for (const locale of LOCALES) {
		paths.push({
			params: { locale, type: 'site', slug: 'home' },
			props: {
				card: {
					title: t(settings.title, locale) || brand,
					subtitle: t(settings.shortBio, locale),
					brand,
					colors,
				},
			},
		});
		for (const project of projects) {
			if (!project.slug) continue;
			paths.push({
				params: { locale, type: 'projects', slug: project.slug },
				props: {
					card: {
						title: t(project.title, locale),
						subtitle: t(project.summary, locale),
						brand,
						colors,
					},
				},
			});
		}
		for (const post of await loadPosts(locale)) {
			paths.push({
				params: { locale, type: 'blog', slug: post.slug },
				props: {
					card: { title: post.title, subtitle: post.excerpt ?? '', brand, colors },
				},
			});
		}
	}
	return paths;
};

export const GET: APIRoute<{ card: OgCard }> = async ({ props }) => {
	const png = await renderOgPng(props.card);
	return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
