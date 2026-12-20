import { describe, expect, it } from 'vitest';
import { collectTags, formatPostDate, postsWithTag, readingTime } from '../src/lib/blog/model.ts';
import type { RawBodyBlock } from '../src/lib/projects/model.ts';

const paragraph = (words: number): RawBodyBlock => ({
	_type: 'block',
	_key: 'p',
	children: [{ text: Array.from({ length: words }, () => 'word').join(' ') }],
});

describe('readingTime', () => {
	it('counts 200 words per minute', () => {
		expect(readingTime([paragraph(400)])).toBe(2);
	});

	it('rounds up and never reports less than one minute', () => {
		expect(readingTime([paragraph(201)])).toBe(2);
		expect(readingTime([])).toBe(1);
		expect(readingTime(null)).toBe(1);
	});

	it('ignores non-text blocks', () => {
		const image = {
			_type: 'imageBlock',
			_key: 'i',
			caption: {},
			picture: {},
		} as unknown as RawBodyBlock;
		expect(readingTime([image, paragraph(200)])).toBe(1);
	});
});

describe('tags', () => {
	const posts = [
		{ tags: ['Design Systems', 'frontend'] },
		{ tags: ['design-systems', 'Process'] },
		{ tags: null },
	];

	it('collects distinct slugs with post counts, sorted by name', () => {
		expect(collectTags(posts)).toEqual([
			{ slug: 'design-systems', name: 'Design Systems', count: 2 },
			{ slug: 'frontend', name: 'frontend', count: 1 },
			{ slug: 'process', name: 'Process', count: 1 },
		]);
	});

	it('filters posts by the slug of their tag', () => {
		expect(postsWithTag(posts, 'design-systems')).toHaveLength(2);
		expect(postsWithTag(posts, 'process')).toEqual([posts[1]]);
		expect(postsWithTag(posts, 'missing')).toEqual([]);
	});
});

describe('formatPostDate', () => {
	it('formats in the requested locale and pins the UTC day', () => {
		expect(formatPostDate('2025-01-10T23:30:00Z', 'en')).toBe('January 10, 2025');
		expect(formatPostDate('2025-01-10T09:00:00Z', 'id')).toBe('10 Januari 2025');
	});
});
