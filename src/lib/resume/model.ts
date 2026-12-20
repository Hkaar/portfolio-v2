import { getUi, localePath, t, type Locale, type LocalizedField } from '../i18n/index.ts';
import {
	mapAchievements,
	mapEducation,
	mapExperience,
	mapSkills,
	toProjectCard,
	type RawProject,
} from '../sanity/mappers.ts';

/** Sections a resume can show. Order here is the order in the generated PDF. */
export const RESUME_SECTIONS = [
	'summary',
	'experience',
	'education',
	'skills',
	'achievements',
	'projects',
] as const;
export type ResumeSection = (typeof RESUME_SECTIONS)[number];

/** Used when the editor has not saved a `resume` document yet. Matches the schema's initial value. */
const DEFAULT_SECTIONS: readonly ResumeSection[] = RESUME_SECTIONS.filter((s) => s !== 'projects');

/** Raw `/resume` query result (`resumeQuery`). */
export type ResumeData = {
	settings: {
		name: string | null;
		title: LocalizedField;
		shortBio: LocalizedField;
		location: string | null;
		email: string | null;
		socials: { platform: string | null; url: string | null }[] | null;
	} | null;
	resume: {
		useOverride: boolean | null;
		includeSections: string[] | null;
		overrideFile: { en: string | null; id: string | null } | null;
	} | null;
	experience: Parameters<typeof mapExperience>[0]['items'];
	education: Parameters<typeof mapEducation>[0]['items'];
	achievements: Parameters<typeof mapAchievements>[0]['items'];
	skills: Parameters<typeof mapSkills>[0]['groups'];
	projects: RawProject[] | null;
};

export type ResumeExperience = {
	id: string;
	role: string | null;
	company: string | null;
	location: string | null;
	startLabel: string;
	endLabel: string;
	current: boolean;
	bullets: string[];
};

export type ResumeEducation = {
	id: string;
	degree: string | null;
	institution: string | null;
	period: string;
	note: string | null;
};

export type ResumeAchievementGroup = {
	year: string;
	items: {
		id: string;
		title: string | null;
		issuer: string | null;
		date: string;
		description: string | null;
		link: { label: string | null; url: string } | null;
	}[];
};

export type ResumeProject = {
	id: string;
	title: string;
	role: string | null;
	year: number | null;
	summary: string;
	/** Absolute when a site URL was given, otherwise a locale-prefixed path. */
	href: string | null;
	stack: string[];
};

export type ResumeSections = {
	summary?: string;
	experience?: ResumeExperience[];
	education?: ResumeEducation[];
	skills?: { id: string; title: string | null; skills: string[] }[];
	achievements?: ResumeAchievementGroup[];
	projects?: ResumeProject[];
};

/**
 * Shared by the HTML resume and the PDF so both show the same content. A section key is present
 * only when the editor included it and it has content.
 */
export type ResumeModel = {
	locale: Locale;
	name: string;
	title: string | null;
	location: string | null;
	email: string | null;
	links: { label: string; url: string }[];
	headings: Record<ResumeSection, string>;
	sections: ResumeSections;
};

export function buildResumeModel(data: ResumeData, locale: Locale, site?: URL): ResumeModel {
	const ui = getUi(locale);
	const include = new Set<string>(data.resume?.includeSections ?? DEFAULT_SECTIONS);
	const has = (section: ResumeSection) => include.has(section);
	const sections: ResumeSections = {};

	const summary = t(data.settings?.shortBio, locale).trim();
	if (has('summary') && summary) sections.summary = summary;

	const experience = mapExperience({ items: data.experience }, locale);
	if (has('experience') && experience) {
		sections.experience = [...experience]
			.sort((a, b) => (b.startDate ?? '').localeCompare(a.startDate ?? ''))
			.map((e) => ({
				id: e.id,
				role: e.role,
				company: e.company,
				location: e.location,
				startLabel: formatMonth(e.startDate, locale),
				endLabel: e.endDate ? formatMonth(e.endDate, locale) : ui.common.present,
				current: !e.endDate,
				bullets: e.bullets,
			}));
	}

	const education = mapEducation({ items: data.education }, locale);
	if (has('education') && education) {
		sections.education = education.map((e) => ({
			id: e.id,
			degree: e.degree,
			institution: e.institution,
			period: `${e.startYear ?? ''} – ${e.endYear ?? ui.common.present}`,
			note: e.note,
		}));
	}

	const skills = mapSkills({ groups: data.skills }, locale);
	if (has('skills') && skills) {
		sections.skills = skills.map((g) => ({
			id: g.id,
			title: g.title,
			skills: g.skills.map((s) => s.name ?? '').filter(Boolean),
		}));
	}

	const achievements = mapAchievements({ items: data.achievements }, locale);
	if (has('achievements') && achievements) {
		sections.achievements = groupByYear(achievements, locale);
	}

	if (has('projects') && data.projects?.length) {
		sections.projects = data.projects.map((p) => {
			const card = toProjectCard(p, locale);
			const path = card.href ? localePath(card.href, locale) : null;
			return {
				id: card.id,
				title: card.title,
				role: card.role,
				year: card.year,
				summary: card.summary,
				href: path && site ? new URL(path, site).href : path,
				stack: card.stack,
			};
		});
	}

	return {
		locale,
		name: data.settings?.name ?? '',
		title: t(data.settings?.title, locale).trim() || null,
		location: data.settings?.location ?? null,
		email: data.settings?.email ?? null,
		links: (data.settings?.socials ?? []).flatMap((s) =>
			s.url ? [{ label: s.platform ?? s.url, url: s.url }] : [],
		),
		headings: {
			summary: ui.resume.summary,
			experience: ui.resume.experience,
			education: ui.resume.education,
			skills: ui.resume.skills,
			achievements: ui.resume.achievements,
			projects: ui.resume.projects,
		},
		sections,
	};
}

function formatMonth(value: string | null, locale: Locale): string {
	if (!value) return '';
	return new Intl.DateTimeFormat(locale, {
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC',
	}).format(new Date(`${value}T00:00:00Z`));
}

export function groupByYear(
	items: {
		id: string;
		title: string | null;
		issuer: string | null;
		date: string | null;
		description: string | null;
		link: { label: string | null; url: string } | null;
	}[],
	locale: Locale,
): ResumeAchievementGroup[] {
	const groups = new Map<string, ResumeAchievementGroup>();
	for (const item of items) {
		const year = item.date?.slice(0, 4) ?? '';
		let group = groups.get(year);
		if (!group) {
			group = { year, items: [] };
			groups.set(year, group);
		}
		group.items.push({ ...item, date: formatMonth(item.date, locale) });
	}
	return [...groups.values()];
}
