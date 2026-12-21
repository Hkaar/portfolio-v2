import { getUi, t, type Locale, type LocalizedField, type Ui } from '../i18n/index.ts';
import type { GithubStats } from '../github.ts';
import {
	mapAchievements,
	mapContactCta,
	mapEducation,
	mapExperience,
	mapFeaturedProjects,
	mapLatestPosts,
	mapSkills,
	mapStats,
	mapStatus,
	mapTestimonials,
	type RawSection,
	type RawStatus,
} from './mappers.ts';

export type SectionContext = {
	locale: Locale;
	status: RawStatus;
	name: string;
	tagline: string | null;
	bio: string | null;
	github: GithubStats | null;
	email: string | null;
};

export type SectionEntry = { component: string; props: Record<string, unknown> };

type With<T> = RawSection & T;

/** Heading, anchor and the data each section component needs. Null means render nothing. */
export function buildSection(raw: RawSection, ctx: SectionContext): SectionEntry | null {
	const ui = getUi(ctx.locale);
	const heading = sectionHeading(raw, ui, ctx.locale);
	const base = { anchorId: raw.anchorId, heading, locale: ctx.locale };

	switch (raw._type) {
		case 'heroSection': {
			const r = raw as With<{
				media: unknown;
				showreelUrl: string | null;
				showreelFileUrl: string | null;
			}>;
			return entry('Hero', {
				...base,
				name: ctx.name,
				tagline: ctx.tagline,
				availability: ctx.status?.availability ?? null,
				media: r.media,
				showreelUrl: r.showreelUrl,
				showreelFile: r.showreelFileUrl,
			});
		}
		case 'statusSection': {
			const status = mapStatus(ctx.status, ctx.locale);
			return status ? entry('Status', { ...base, status }) : null;
		}
		case 'aboutSection': {
			const r = raw as With<{ ctaLabel: LocalizedField }>;
			const ctaLabel = t(r.ctaLabel, ctx.locale).trim() || null;
			return ctx.bio ? entry('About', { ...base, bio: ctx.bio, ctaLabel }) : null;
		}
		case 'featuredProjectsSection': {
			const featured = mapFeaturedProjects(
				raw as With<Parameters<typeof mapFeaturedProjects>[0]>,
				ctx.locale,
			);
			return featured ? entry('FeaturedProjects', { ...base, ...featured }) : null;
		}
		case 'statsSection': {
			const metrics = mapStats(raw as With<Parameters<typeof mapStats>[0]>, ctx.locale);
			return metrics ? entry('Stats', { ...base, metrics }) : null;
		}
		case 'skillsSection': {
			const groups = mapSkills(raw as With<Parameters<typeof mapSkills>[0]>, ctx.locale);
			return groups ? entry('Skills', { ...base, groups }) : null;
		}
		case 'experienceSection': {
			const r = raw as With<Parameters<typeof mapExperience>[0]>;
			const items = mapExperience({ ...r, limit: r.limit ?? 3 }, ctx.locale);
			return items
				? entry('Experience', { ...base, items, total: r.items?.length ?? items.length })
				: null;
		}
		case 'educationSection': {
			const items = mapEducation(raw as With<Parameters<typeof mapEducation>[0]>, ctx.locale);
			return items ? entry('Education', { ...base, items }) : null;
		}
		case 'achievementsSection': {
			const items = mapAchievements(raw as With<Parameters<typeof mapAchievements>[0]>, ctx.locale);
			return items ? entry('Achievements', { ...base, items }) : null;
		}
		case 'testimonialsSection': {
			const items = mapTestimonials(raw as With<Parameters<typeof mapTestimonials>[0]>, ctx.locale);
			return items ? entry('Testimonials', { ...base, items }) : null;
		}
		case 'latestPostsSection': {
			const items = mapLatestPosts(raw as With<Parameters<typeof mapLatestPosts>[0]>);
			return items ? entry('LatestPosts', { ...base, items }) : null;
		}
		case 'contactCtaSection': {
			const cta = mapContactCta(raw as With<Parameters<typeof mapContactCta>[0]>, ctx.locale);
			return entry('ContactCta', {
				...base,
				...cta,
				availability: ctx.status?.availability ?? null,
				email: ctx.email,
			});
		}
		case 'githubSection': {
			// Without stats (no token, or the request failed) the section is left out entirely.
			if (!ctx.github) return null;
			return entry('Github', {
				...base,
				stats: ctx.github,
				showLanguages: raw.showLanguages !== false,
			});
		}
		default:
			console.warn(`[sections] unknown section type "${raw._type}" (key ${raw._key}) — skipped`);
			return null;
	}
}

function entry(component: string, props: Record<string, unknown>): SectionEntry {
	return { component, props };
}

function sectionHeading(raw: RawSection, ui: Ui, locale: Locale): string | null {
	const explicit = t(raw.heading, locale).trim();
	if (explicit) return explicit;
	const key = raw._type.replace(/Section$/, '') as keyof Ui['sections'];
	return ui.sections[key] ?? null;
}
