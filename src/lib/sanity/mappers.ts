import { getUi, t, type Locale, type LocalizedField } from '../i18n/index.ts';
import type { ImageSource } from './image.ts';

// Narrow raw shapes for the home page query. Local so mappers stay testable without Sanity.

export type RawImage = ImageSource;
export type RawAltImage = { alt: LocalizedField; image: RawImage | null } | null;

export type RawProject = {
	_id: string;
	slug: string | null;
	title: LocalizedField;
	summary: LocalizedField;
	type: string | null;
	role: LocalizedField;
	year: number | null;
	featured: boolean | null;
	cover: RawAltImage;
	stack: ({ _id: string; name: string | null; slug: string | null } | null)[] | null;
};

export type RawSection = {
	_key: string;
	_type: string;
	anchorId: string | null;
	heading: LocalizedField;
	[field: string]: unknown;
};

export type RawStatus = {
	availability: 'open-to-work' | 'freelance' | 'busy' | 'not-available' | null;
	headline: LocalizedField;
	currentlyBuilding: LocalizedField;
	currentlyLearning: LocalizedField;
	basedIn: string | null;
	updatedAt: string | null;
} | null;

export type RawHomePage = {
	status: RawStatus;
	sections: RawSection[] | null;
};

export type SectionBase = { key: string; anchorId: string | null; heading: string | null };

export type Metric = { value: string; label: string };

export type ProjectCard = {
	id: string;
	href: string | null;
	title: string;
	summary: string;
	type: string | null;
	role: string | null;
	year: number | null;
	cover: RawAltImage;
	stack: string[];
};

function text(field: LocalizedField, locale: Locale): string | null {
	const value = t(field, locale).trim();
	return value === '' ? null : value;
}

function limited<T>(items: T[], limit: number | null | undefined): T[] {
	return limit == null ? items : items.slice(0, limit);
}

export function mapFeaturedProjects(
	raw: {
		layout?: string | null;
		limit?: number | null;
		picked?: (RawProject | null)[] | null;
		featured?: RawProject[] | null;
	},
	locale: Locale,
): (SectionBase & { layout: 'stack' | 'grid'; projects: ProjectCard[] }) | null {
	const source = (raw.picked ?? []).filter((p): p is RawProject => p !== null);
	const pool = source.length > 0 ? source : (raw.featured ?? []);
	const projects = limited(pool, raw.limit).map((p) => toProjectCard(p, locale));
	if (projects.length === 0) return null;
	return {
		key: '',
		anchorId: null,
		heading: null,
		layout: raw.layout === 'grid' ? 'grid' : 'stack',
		projects,
	};
}

export function toProjectCard(p: RawProject, locale: Locale): ProjectCard {
	return {
		id: p._id,
		href: p.slug ? `/projects/${p.slug}` : null,
		title: t(p.title, locale),
		summary: t(p.summary, locale),
		type: p.type,
		role: text(p.role, locale),
		year: p.year,
		cover: p.cover,
		stack: (p.stack ?? []).flatMap((s) => (s?.name ? [s.name] : [])),
	};
}

export function mapStatus(status: RawStatus, locale: Locale) {
	if (!status) return null;
	return {
		availability: status.availability,
		headline: text(status.headline, locale),
		building: text(status.currentlyBuilding, locale),
		learning: text(status.currentlyLearning, locale),
		basedIn: status.basedIn,
		updatedAt: status.updatedAt,
	};
}

export function mapStats(
	raw: {
		mode?: string | null;
		metrics?: { value?: string | null; label: LocalizedField }[] | null;
		computed?: { shipped: number; firstStart: string | null } | null;
	},
	locale: Locale,
	now: Date = new Date(),
): Metric[] | null {
	const ui = getUi(locale);
	let metrics: Metric[];
	if (raw.mode === 'computed' && raw.computed) {
		metrics = [];
		if (raw.computed.shipped > 0) {
			metrics.push({ value: String(raw.computed.shipped), label: ui.stats.shipped });
		}
		if (raw.computed.firstStart) {
			const start = Number(raw.computed.firstStart.slice(0, 4));
			const years = Math.max(1, now.getFullYear() - start);
			metrics.push({ value: `${years}+`, label: ui.stats.years });
		}
	} else {
		metrics = (raw.metrics ?? []).flatMap((m) => {
			const value = m.value?.trim() ?? '';
			const label = t(m.label, locale).trim();
			return value && label ? [{ value, label }] : [];
		});
	}
	return metrics.length > 0 ? metrics : null;
}

export function mapLogos(
	items:
		| {
				_id: string;
				name: string | null;
				url: string | null;
				light: RawImage | null;
				dark: RawImage | null;
		  }[]
		| null,
):
	| {
			_id: string;
			name: string | null;
			url: string | null;
			light: RawImage | null;
			dark: RawImage | null;
	  }[]
	| null {
	const list = items ?? [];
	return list.length > 0 ? list : null;
}

export function mapSkills(
	raw: {
		onlyFeatured?: boolean | null;
		groups?:
			| {
					_id: string;
					title: LocalizedField;
					skills: {
						_id: string;
						name: string | null;
						slug: string | null;
						featured: boolean | null;
						years: number | null;
						note: LocalizedField;
					}[];
			  }[]
			| null;
	},
	locale: Locale,
) {
	const groups = (raw.groups ?? [])
		.map((g) => ({
			id: g._id,
			title: text(g.title, locale),
			skills: g.skills
				.filter((s) => !raw.onlyFeatured || s.featured === true)
				.map((s) => ({
					id: s._id,
					name: s.name,
					slug: s.slug,
					years: s.years,
					note: text(s.note, locale),
					featured: s.featured,
				})),
		}))
		.filter((g) => g.skills.length > 0);
	return groups.length > 0 ? groups : null;
}

export function mapExperience(
	raw: { limit?: number | null; items?: ExperienceRaw[] | null },
	locale: Locale,
) {
	const items = limited(raw.items ?? [], raw.limit).map((e) => ({
		id: e._id,
		role: text(e.role, locale),
		company: e.company?.name ?? null,
		location: e.location ?? null,
		startDate: e.startDate,
		endDate: e.endDate,
		bullets: (e.bullets ?? []).map((b) => text(b, locale)).filter((b): b is string => b !== null),
	}));
	return items.length > 0 ? items : null;
}

type ExperienceRaw = {
	_id: string;
	role: LocalizedField;
	company: { name: string | null } | null;
	location: string | null;
	startDate: string | null;
	endDate: string | null;
	bullets: LocalizedField[] | null;
};

export function mapEducation(
	raw: {
		limit?: number | null;
		items?:
			| {
					_id: string;
					degree: LocalizedField;
					institution: { name: string | null } | null;
					startYear: number | null;
					endYear: number | null;
					note: LocalizedField;
			  }[]
			| null;
	},
	locale: Locale,
) {
	const items = limited(raw.items ?? [], raw.limit).map((e) => ({
		id: e._id,
		degree: text(e.degree, locale),
		institution: e.institution?.name ?? null,
		startYear: e.startYear,
		endYear: e.endYear,
		note: text(e.note, locale),
	}));
	return items.length > 0 ? items : null;
}

export function mapAchievements(
	raw: {
		limit?: number | null;
		items?:
			| {
					_id: string;
					title: LocalizedField;
					issuer: string | null;
					date: string | null;
					description: LocalizedField;
					link: { label: LocalizedField; url: string | null } | null;
			  }[]
			| null;
	},
	locale: Locale,
) {
	const items = limited(raw.items ?? [], raw.limit).map((a) => ({
		id: a._id,
		title: text(a.title, locale),
		issuer: a.issuer,
		date: a.date,
		description: text(a.description, locale),
		link: a.link?.url ? { label: text(a.link.label, locale), url: a.link.url } : null,
	}));
	return items.length > 0 ? items : null;
}

export function mapTestimonials(
	raw: {
		items?:
			| {
					_id: string;
					quote: LocalizedField;
					author: string | null;
					authorRole: LocalizedField;
					organization: { name: string | null } | null;
					avatar: RawAltImage;
			  }[]
			| null;
	},
	locale: Locale,
) {
	const items = (raw.items ?? []).map((q) => ({
		id: q._id,
		quote: t(q.quote, locale),
		author: q.author,
		authorRole: text(q.authorRole, locale),
		organization: q.organization?.name ?? null,
		avatar: q.avatar,
	}));
	return items.length > 0 ? items : null;
}

export function mapLatestPosts(raw: {
	limit?: number | null;
	items?:
		| {
				_id: string;
				slug: string | null;
				title: string | null;
				excerpt: string | null;
				publishedAt: string | null;
				cover: RawAltImage;
		  }[]
		| null;
}) {
	const items = limited(raw.items ?? [], raw.limit).map((p) => ({
		id: p._id,
		href: p.slug ? `/blog/${p.slug}` : null,
		title: p.title,
		excerpt: p.excerpt,
		publishedAt: p.publishedAt,
		cover: p.cover,
	}));
	return items.length > 0 ? items : null;
}

export function mapContactCta(
	raw: { text: LocalizedField; buttonLabel: LocalizedField },
	locale: Locale,
) {
	return {
		text: text(raw.text, locale),
		buttonLabel: text(raw.buttonLabel, locale) ?? getUi(locale).nav.contact,
	};
}
