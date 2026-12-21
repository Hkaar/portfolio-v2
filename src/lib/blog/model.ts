import { slugify } from '../slug.ts';
import type { RawAltImage } from '../sanity/mappers.ts';
import type { RawBodyBlock } from '../projects/model.ts';

/** A post as the list and detail queries project it. `body` is only on detail queries. */
export type BlogPost = {
	_id: string;
	/** Only on the detail query. */
	_updatedAt?: string;
	/** Only on the detail query. Editor overrides for the title and description tags. */
	seo?: { title: string | null; description: string | null } | null;
	slug: string;
	title: string;
	excerpt: string | null;
	publishedAt: string;
	tags: string[] | null;
	cover: RawAltImage;
	body?: RawBodyBlock[] | null;
};

export type TagCount = { slug: string; name: string; count: number };

const WORDS_PER_MINUTE = 200;

/** Minutes to read the text in a Portable Text array, at 200 words per minute, at least 1. */
export function readingTime(blocks: readonly RawBodyBlock[] | null | undefined): number {
	let words = 0;
	for (const block of blocks ?? []) {
		if (block._type !== 'block') continue;
		for (const child of block.children ?? []) {
			const text = typeof child === 'object' && child && 'text' in child ? child.text : undefined;
			const trimmed = typeof text === 'string' ? text.trim() : '';
			if (trimmed) words += trimmed.split(/\s+/).length;
		}
	}
	return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

/** Distinct tags across posts with their post counts, sorted by name. Tag slugs are unique. */
export function collectTags(posts: readonly Pick<BlogPost, 'tags'>[]): TagCount[] {
	const byName = new Map<string, TagCount>();
	for (const post of posts) {
		const seen = new Set<string>();
		for (const name of post.tags ?? []) {
			const slug = slugify(name);
			if (!slug || seen.has(slug)) continue;
			seen.add(slug);
			const entry = byName.get(slug);
			if (entry) entry.count += 1;
			else byName.set(slug, { slug, name: name.trim(), count: 1 });
		}
	}
	return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function postsWithTag<T extends Pick<BlogPost, 'tags'>>(
	posts: readonly T[],
	tagSlug: string,
): T[] {
	return posts.filter((post) => (post.tags ?? []).some((name) => slugify(name) === tagSlug));
}

/** Locale-specific date, pinned to UTC so a build on any machine prints the same day. */
export function formatPostDate(iso: string, locale: string): string {
	return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
		new Date(iso),
	);
}
