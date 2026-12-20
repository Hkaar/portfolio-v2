import { t, type Locale } from '../i18n/index.ts';
import type { SiteSettings } from '../../sanity.types.ts';

type Json = Record<string, unknown>;

const CONTEXT = 'https://schema.org';

/** The owner of the site, for the home page. `undefined` fields are dropped when serialized. */
export function personLd(settings: SiteSettings, locale: Locale, url: string): Json {
	const sameAs = (settings.socials ?? []).flatMap((social) => (social.url ? [social.url] : []));
	return {
		'@context': CONTEXT,
		'@type': 'Person',
		name: settings.name || undefined,
		jobTitle: t(settings.title, locale) || undefined,
		description: t(settings.shortBio, locale) || undefined,
		url,
		sameAs,
	};
}

type WorkInput = {
	/** The page's title (`name` for CreativeWork, `headline` for BlogPosting). */
	title: string;
	description?: string | null;
	url: string;
	image: string;
	author: string;
	locale: Locale;
	/** Required for BlogPosting. ISO date. */
	datePublished?: string;
};

/** A portfolio project page. */
export function creativeWorkLd(input: WorkInput): Json {
	return {
		'@context': CONTEXT,
		'@type': 'CreativeWork',
		name: input.title,
		description: input.description || undefined,
		url: input.url,
		image: input.image,
		inLanguage: input.locale,
		author: { '@type': 'Person', name: input.author },
	};
}

/** A blog post detail page. */
export function blogPostingLd(input: WorkInput & { datePublished: string }): Json {
	return {
		'@context': CONTEXT,
		'@type': 'BlogPosting',
		headline: input.title,
		description: input.description || undefined,
		url: input.url,
		image: input.image,
		inLanguage: input.locale,
		datePublished: input.datePublished,
		author: { '@type': 'Person', name: input.author },
	};
}
