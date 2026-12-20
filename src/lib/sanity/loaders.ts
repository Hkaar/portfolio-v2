import type { HomePageQueryResult, SiteSettings } from '../../sanity.types.ts';
import type { Locale } from '../i18n/index.ts';
import { sanityClient, SANITY_CONFIG } from './client.ts';
import {
	aboutPageQuery,
	homePageQuery,
	postDetailQuery,
	postListQuery,
	postTranslationsQuery,
	projectBySlugQuery,
	projectNavQuery,
	projectsQuery,
	resumeQuery,
	siteSettingsQuery,
} from './queries.ts';
import type { BlogPost } from '../blog/model.ts';
import type { AboutPageData } from '../about/model.ts';
import type { ResumeData } from '../resume/model.ts';
import type { ProjectNavItem, RawProjectCard, RawProjectDetail } from '../projects/model.ts';
import { fetchGithubStats, type GithubStats } from '../github.ts';

const githubCache = new Map<string, Promise<GithubStats | null>>();

/** One GitHub request per username per build. Null means the section should not render. */
export function loadGithubStats(username: string): Promise<GithubStats | null> {
	let pending = githubCache.get(username);
	if (!pending) {
		pending = fetchGithubStats(username);
		githubCache.set(username, pending);
	}
	return pending;
}

// One request per query+params per build; the cache is dropped on failure so a retry can succeed.
const cache = new Map<string, Promise<unknown>>();

export function fetchQuery<T>(query: string, params: Record<string, unknown> = {}): Promise<T> {
	const key = query + JSON.stringify(params);
	const cached = cache.get(key);
	if (cached) return cached as Promise<T>;
	const pending = sanityClient.fetch<T>(query, params);
	cache.set(key, pending);
	pending.catch(() => cache.delete(key));
	return pending;
}

async function requireDocument<T>(
	type: string,
	query: string,
	params: Record<string, unknown> = {},
): Promise<T> {
	const doc = await fetchQuery<T | null>(query, params);
	if (!doc) {
		throw new Error(
			`Missing required document "${type}" in dataset "${SANITY_CONFIG.dataset}". Run the seed script or create it in the Studio.`,
		);
	}
	return doc;
}

export function loadSiteSettings(): Promise<SiteSettings> {
	return requireDocument<SiteSettings>('siteSettings', siteSettingsQuery);
}

export function loadHomePage(locale: Locale): Promise<HomePageQueryResult> {
	return requireDocument<HomePageQueryResult>('homePage', homePageQuery, { locale });
}

export function loadAboutPage(): Promise<AboutPageData> {
	return requireDocument<AboutPageData>('siteSettings', aboutPageQuery);
}

export function loadResume(): Promise<ResumeData> {
	return requireDocument<ResumeData>('resume', resumeQuery);
}

export function loadProjects(): Promise<RawProjectCard[]> {
	return fetchQuery<RawProjectCard[]>(projectsQuery);
}

/** Null when no project has the slug. The detail page turns that into a 404. */
export function loadProject(slug: string): Promise<RawProjectDetail | null> {
	return fetchQuery<RawProjectDetail | null>(projectBySlugQuery, { slug });
}

export function loadProjectNav(): Promise<ProjectNavItem[]> {
	return fetchQuery<ProjectNavItem[]>(projectNavQuery);
}
