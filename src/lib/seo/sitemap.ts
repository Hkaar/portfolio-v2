import { LOCALES, localePath, type Locale } from '../i18n/index.ts';
import type { SitemapLastmodQueryResult } from '../../sanity.types.ts';

/**
 * URL path → last edit (ISO) for sitemap `<lastmod>`. Detail pages use their document's
 * `_updatedAt`. The `/projects` and `/blog` lists use their newest item. Other pages get none,
 * because no single document dates them.
 */
export function lastmodByPath(data: SitemapLastmodQueryResult): Map<string, string> {
	const out = new Map<string, string>();
	const touch = (path: string, date: string) => {
		const current = out.get(path);
		if (!current || date > current) out.set(path, date);
	};
	for (const project of data.projects) {
		for (const locale of LOCALES) {
			touch(localePath(`/projects/${project.slug}`, locale), project._updatedAt);
			touch(localePath('/projects', locale), project._updatedAt);
		}
	}
	for (const post of data.posts) {
		const locale = LOCALES.find((code): code is Locale => code === post.language);
		if (!locale) continue;
		touch(localePath(`/blog/${post.slug}`, locale), post._updatedAt);
		touch(localePath('/blog', locale), post._updatedAt);
	}
	return out;
}
