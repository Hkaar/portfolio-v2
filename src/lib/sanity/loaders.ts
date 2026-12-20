import type { HomePageQueryResult, SiteSettings } from '../../sanity.types.ts';
import type { Locale } from '../i18n/index.ts';
import { sanityClient, SANITY_CONFIG } from './client.ts';
import { homePageQuery, siteSettingsQuery } from './queries.ts';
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
