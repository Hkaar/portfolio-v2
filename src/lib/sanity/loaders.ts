import type { HomePage, SiteSettings, Status } from '../../sanity.types.ts';
import { sanityClient, SANITY_CONFIG } from './client.ts';
import { homePageQuery, siteSettingsQuery, statusQuery } from './queries.ts';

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

async function requireDocument<T>(type: string, query: string): Promise<T> {
	const doc = await fetchQuery<T | null>(query);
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

export function loadHomePage(): Promise<HomePage> {
	return requireDocument<HomePage>('homePage', homePageQuery);
}

/** Optional: a dataset may have no status document yet. */
export function loadStatus(): Promise<Status | null> {
	return fetchQuery<Status | null>(statusQuery);
}
