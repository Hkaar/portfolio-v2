import { getUi, localePath, t, tBlock, type Locale, type LocalizedField } from '../i18n/index.ts';
import type { ImageSource } from '../sanity/image.ts';

// Raw shapes from `projectsQuery`, `projectBySlugQuery` and `projectNavQuery`. Pure, so tests
// run without the Sanity client.

type RawPicture = { alt: LocalizedField; image: ImageSource | null } | null;
type RawSkill = { _id: string; name: string | null; slug: string | null } | null;

export type RawProjectCard = {
	_id: string;
	slug: string | null;
	title: LocalizedField;
	summary: LocalizedField;
	type: string | null;
	role: LocalizedField;
	year: number | null;
	featured: boolean | null;
	cover: RawPicture;
	stack: RawSkill[] | null;
};

export type RawTextBlock = {
	_type: 'block';
	_key: string;
	style?: string | null;
	listItem?: string | null;
	level?: number | null;
	children?: unknown[] | null;
	markDefs?: unknown[] | null;
};

export type RawBodyBlock =
	| RawTextBlock
	| { _type: 'imageBlock'; _key: string; caption: LocalizedField; picture: RawPicture }
	| { _type: 'galleryBlock'; _key: string; pictures: RawPicture[] | null }
	| {
			_type: 'beforeAfterBlock';
			_key: string;
			caption: LocalizedField;
			beforePicture: RawPicture;
			afterPicture: RawPicture;
	  }
	| {
			_type: 'metricRowBlock';
			_key: string;
			items: { value: string | null; label: LocalizedField }[] | null;
	  }
	| {
			_type: 'codeBlock';
			_key: string;
			language: string | null;
			filename: string | null;
			code: string | null;
	  }
	| { _type: 'calloutBlock'; _key: string; tone: string | null; text: string | null };

export type RawProjectDetail = RawProjectCard & {
	_updatedAt: string;
	company: { name: string | null } | null;
	heroVideo: string | null;
	gallery: RawPicture[] | null;
	links: { label: LocalizedField; url: string | null; kind: string | null }[] | null;
	metrics: { value: string | null; label: LocalizedField }[] | null;
	body: { en: RawBodyBlock[] | null; id: RawBodyBlock[] | null } | null;
	seo: { title: string | null; description: string | null } | null;
};

export type Picture = { alt: string; image: ImageSource };
export type Metric = { value: string; label: string };
export type Skill = { slug: string; name: string };

export type ProjectListItem = {
	id: string;
	slug: string;
	href: string;
	title: string;
	summary: string;
	type: string | null;
	role: string | null;
	year: number | null;
	cover: Picture | null;
	skills: Skill[];
};

/** Portable Text after locale resolution: custom blocks carry plain strings and resolved images. */
export type LocalBlock =
	| RawTextBlock
	| { _type: 'imageBlock'; _key: string; caption: string | null; picture: Picture }
	| { _type: 'galleryBlock'; _key: string; pictures: Picture[] }
	| {
			_type: 'beforeAfterBlock';
			_key: string;
			caption: string | null;
			label: string;
			beforeLabel: string;
			afterLabel: string;
			before: Picture;
			after: Picture;
	  }
	| { _type: 'metricRowBlock'; _key: string; items: Metric[] }
	| { _type: 'codeBlock'; _key: string; language: string; filename: string | null; code: string }
	| { _type: 'calloutBlock'; _key: string; tone: 'info' | 'tip' | 'warning'; text: string };

export type ProjectDetail = {
	id: string;
	slug: string;
	title: string;
	summary: string;
	type: string | null;
	role: string | null;
	year: number | null;
	company: string | null;
	cover: Picture | null;
	heroVideo: string | null;
	skills: Skill[];
	gallery: Picture[];
	links: { label: string; url: string; kind: string | null }[];
	metrics: Metric[];
	/** Raw page-locale blocks; `PortableBody` resolves their locale fields when rendering. */
	body: readonly RawBodyBlock[];
	seo: { title: string | null; description: string | null };
};

export type ProjectNavItem = { slug: string; title: LocalizedField };

function optionalText(field: LocalizedField, locale: Locale): string | null {
	const value = t(field, locale).trim();
	return value === '' ? null : value;
}

function picture(raw: RawPicture, locale: Locale): Picture | null {
	if (!raw?.image) return null;
	return { alt: t(raw.alt, locale), image: raw.image };
}

function pictures(raw: RawPicture[] | null | undefined, locale: Locale): Picture[] {
	return (raw ?? []).flatMap((item) => {
		const resolved = picture(item, locale);
		return resolved ? [resolved] : [];
	});
}

function skills(raw: RawSkill[] | null | undefined): Skill[] {
	return (raw ?? []).flatMap((skill) =>
		skill?.slug && skill.name ? [{ slug: skill.slug, name: skill.name }] : [],
	);
}

/** Resolves the localized fields of one body block. Blocks whose image is missing are dropped. */
function localizeBlock(block: RawBodyBlock, locale: Locale): LocalBlock | null {
	switch (block._type) {
		case 'imageBlock': {
			const resolved = picture(block.picture, locale);
			return resolved
				? {
						_type: 'imageBlock',
						_key: block._key,
						caption: optionalText(block.caption, locale),
						picture: resolved,
					}
				: null;
		}
		case 'galleryBlock':
			return {
				_type: 'galleryBlock',
				_key: block._key,
				pictures: pictures(block.pictures, locale),
			};
		case 'beforeAfterBlock': {
			const before = picture(block.beforePicture, locale);
			const after = picture(block.afterPicture, locale);
			return before && after
				? {
						_type: 'beforeAfterBlock',
						_key: block._key,
						caption: optionalText(block.caption, locale),
						label: getUi(locale).projects.beforeAfter,
						beforeLabel: getUi(locale).projects.before,
						afterLabel: getUi(locale).projects.after,
						before,
						after,
					}
				: null;
		}
		case 'metricRowBlock':
			return {
				_type: 'metricRowBlock',
				_key: block._key,
				items: (block.items ?? []).flatMap((item) =>
					item.value ? [{ value: item.value, label: t(item.label, locale) }] : [],
				),
			};
		case 'codeBlock':
			return block.code
				? {
						_type: 'codeBlock',
						_key: block._key,
						language: block.language || 'text',
						filename: block.filename || null,
						code: block.code,
					}
				: null;
		case 'calloutBlock':
			return block.text
				? {
						_type: 'calloutBlock',
						_key: block._key,
						tone: block.tone === 'tip' || block.tone === 'warning' ? block.tone : 'info',
						text: block.text,
					}
				: null;
		case 'block':
			return block;
	}
}

/** Resolves every block of a Portable Text array for one locale. */
export function localizeBlocks(
	blocks: readonly RawBodyBlock[] | null | undefined,
	locale: Locale,
): LocalBlock[] {
	return (blocks ?? []).flatMap((block) => {
		const resolved = localizeBlock(block, locale);
		return resolved ? [resolved] : [];
	});
}

export function toProjectListItem(raw: RawProjectCard, locale: Locale): ProjectListItem | null {
	if (!raw.slug) return null;
	return {
		id: raw._id,
		slug: raw.slug,
		href: localePath(`/projects/${raw.slug}`, locale),
		title: t(raw.title, locale),
		summary: t(raw.summary, locale),
		type: raw.type,
		role: optionalText(raw.role, locale),
		year: raw.year,
		cover: picture(raw.cover, locale),
		skills: skills(raw.stack),
	};
}

export function toProjectDetail(raw: RawProjectDetail, locale: Locale): ProjectDetail | null {
	const card = toProjectListItem(raw, locale);
	if (!card) return null;
	return {
		id: card.id,
		slug: card.slug,
		title: card.title,
		summary: card.summary,
		type: card.type,
		role: card.role,
		year: card.year,
		company: raw.company?.name || null,
		cover: card.cover,
		heroVideo: raw.heroVideo,
		skills: card.skills,
		gallery: pictures(raw.gallery, locale),
		links: (raw.links ?? []).flatMap((link) =>
			link.url ? [{ label: t(link.label, locale), url: link.url, kind: link.kind }] : [],
		),
		metrics: (raw.metrics ?? []).flatMap((metric) =>
			metric.value ? [{ value: metric.value, label: t(metric.label, locale) }] : [],
		),
		body: tBlock<RawBodyBlock>(raw.body ?? undefined, locale),
		seo: { title: raw.seo?.title || null, description: raw.seo?.description || null },
	};
}

/**
 * The projects before and after `slug` in list order, wrapping at both ends. A single project
 * has no neighbours; an unknown slug has none either.
 */
export function prevNext<T extends { slug: string }>(
	items: readonly T[],
	slug: string,
): { prev: T | null; next: T | null } {
	const index = items.findIndex((item) => item.slug === slug);
	if (index < 0 || items.length < 2) return { prev: null, next: null };
	const count = items.length;
	return {
		prev: items[(index - 1 + count) % count] ?? null,
		next: items[(index + 1) % count] ?? null,
	};
}
