import { LOCALES, t, type Locale } from '../i18n/index.ts';
import type { PersonQueryResult, SiteSettings } from '../../sanity.types.ts';

// Pure schema.org builders. Pages combine nodes with `graph()`. `undefined` fields are dropped
// when serialized. Every page points at one Person through a stable `@id`, so search and answer
// engines attribute projects and posts to the same entity.

type Json = Record<string, unknown>;

const CONTEXT = 'https://schema.org';

export const personId = (site: URL) => new URL('/#person', site).href;
const websiteId = (site: URL) => new URL('/#website', site).href;

/** One JSON-LD document holding several linked nodes. */
export function graph(...nodes: Json[]): Json {
	return { '@context': CONTEXT, '@graph': nodes };
}

/** A dereferenced organization; `{}` when the reference is missing. */
type Org = { name?: string | null; url?: string | null };

function organizations(rows: readonly Org[], type: string): Json[] | undefined {
	const seen = new Set<string>();
	const out = rows.flatMap((row) => {
		const name = row.name?.trim();
		if (!name || seen.has(name)) return [];
		seen.add(name);
		return [{ '@type': type, name, url: row.url || undefined }];
	});
	return out.length ? out : undefined;
}

type PersonInput = {
	settings: SiteSettings;
	facts: PersonQueryResult;
	locale: Locale;
	site: URL;
	/** Absolute avatar URL. */
	image?: string;
};

/** The site owner, with skills, current employer and schools from the CV documents. */
export function personNode({ settings, facts, locale, site, image }: PersonInput): Json {
	const sameAs = (settings.socials ?? []).flatMap((social) => (social.url ? [social.url] : []));
	const skills = [...new Set(facts.skills.flatMap((skill) => skill.name?.trim() || []))];
	return {
		'@type': 'Person',
		'@id': personId(site),
		name: settings.name || undefined,
		alternateName: settings.alias || undefined,
		jobTitle: t(settings.title, locale) || undefined,
		description: t(settings.shortBio, locale) || undefined,
		url: new URL('/', site).href,
		image,
		homeLocation: settings.location ? { '@type': 'Place', name: settings.location } : undefined,
		sameAs: sameAs.length ? sameAs : undefined,
		knowsAbout: skills.length ? skills : undefined,
		worksFor: organizations(facts.worksFor, 'Organization'),
		alumniOf: organizations(facts.alumniOf, 'EducationalOrganization'),
	};
}

/** The site itself, published by the Person. */
export function websiteNode(settings: SiteSettings, site: URL): Json {
	return {
		'@type': 'WebSite',
		'@id': websiteId(site),
		name: settings.name || undefined,
		url: new URL('/', site).href,
		inLanguage: [...LOCALES],
		publisher: { '@id': personId(site) },
	};
}

/** The About page: a profile page about the Person. */
export function profilePageNode(url: string, locale: Locale, site: URL): Json {
	return {
		'@type': 'ProfilePage',
		url,
		inLanguage: locale,
		isPartOf: { '@id': websiteId(site) },
		mainEntity: { '@id': personId(site) },
	};
}

/** A reference to the Person that still carries a name when read on its own. */
function author(name: string, site: URL): Json {
	return { '@type': 'Person', '@id': personId(site), name, url: new URL('/', site).href };
}

type WorkInput = {
	title: string;
	description?: string | null;
	url: string;
	/** Absolute URL of the cover, or of the social card when there is no cover. */
	image: string;
	author: string;
	locale: Locale;
	site: URL;
	dateModified?: string | null;
	keywords?: readonly string[];
};

const keywords = (words: readonly string[] | undefined) =>
	words?.length ? words.join(', ') : undefined;

/** A portfolio project page. */
export function creativeWorkNode(input: WorkInput & { year?: number | null }): Json {
	return {
		'@type': 'CreativeWork',
		name: input.title,
		description: input.description || undefined,
		url: input.url,
		mainEntityOfPage: input.url,
		image: input.image,
		inLanguage: input.locale,
		dateCreated: input.year ? String(input.year) : undefined,
		dateModified: input.dateModified || undefined,
		keywords: keywords(input.keywords),
		author: author(input.author, input.site),
	};
}

/** A blog post detail page. */
export function blogPostingNode(input: WorkInput & { datePublished: string }): Json {
	return {
		'@type': 'BlogPosting',
		headline: input.title,
		description: input.description || undefined,
		url: input.url,
		mainEntityOfPage: input.url,
		image: input.image,
		inLanguage: input.locale,
		datePublished: input.datePublished,
		dateModified: input.dateModified || input.datePublished,
		keywords: keywords(input.keywords),
		author: author(input.author, input.site),
	};
}

/** Home → section → page. `items` are in order, each with an absolute URL. */
export function breadcrumbNode(items: readonly { name: string; url: string }[]): Json {
	return {
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			item: item.url,
		})),
	};
}
