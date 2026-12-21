import type { APIRoute } from 'astro';
import { t } from '../lib/i18n/index.ts';
import { toProjectListItem } from '../lib/projects/model.ts';
import { loadPosts, loadProjects, loadSiteSettings } from '../lib/sanity/loaders.ts';
import { buildLlmsTxt } from '../lib/seo/llms.ts';

export const GET: APIRoute = async ({ site }) => {
	if (!site) throw new Error('PUBLIC_SITE_URL must be set to build /llms.txt.');
	const [settings, projects, enPosts, idPosts] = await Promise.all([
		loadSiteSettings(),
		loadProjects(),
		loadPosts('en'),
		loadPosts('id'),
	]);
	const postEntry = (post: (typeof enPosts)[number]) => ({
		title: post.title,
		path: `/blog/${post.slug}`,
		summary: post.excerpt,
	});
	const body = buildLlmsTxt({
		site,
		name: settings.name ?? '',
		alias: settings.alias,
		jobTitle: t(settings.title, 'en'),
		location: settings.location,
		summary: settings.defaultSeo?.description ?? t(settings.shortBio, 'en'),
		projects: projects.flatMap((raw) => {
			const project = toProjectListItem(raw, 'en');
			return project
				? [{ title: project.title, path: project.href, summary: project.summary }]
				: [];
		}),
		posts: { en: enPosts.map(postEntry), id: idPosts.map(postEntry) },
	});
	return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
