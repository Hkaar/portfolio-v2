import { describe, expect, it } from 'vitest';
import {
	extraPages,
	pageBounds,
	pageCount,
	pageItems,
	pagedTitle,
	pagePath,
	padPage,
} from '../src/lib/pagination.ts';

describe('pageCount', () => {
	it('never returns less than one page', () => {
		expect(pageCount(0, 3)).toBe(1);
	});

	it('rounds partial pages up', () => {
		expect(pageCount(3, 3)).toBe(1);
		expect(pageCount(4, 3)).toBe(2);
		expect(pageCount(7, 3)).toBe(3);
	});
});

describe('list pagination helpers', () => {
	it('lists the extra pages after page 1', () => {
		expect(extraPages(0, 6)).toEqual([]);
		expect(extraPages(6, 6)).toEqual([]);
		expect(extraPages(7, 6)).toEqual([2]);
		expect(extraPages(13, 6)).toEqual([2, 3]);
	});

	it('slices one page of items', () => {
		expect(pageItems([1, 2, 3, 4, 5, 6, 7, 8], 2, 6)).toEqual([7, 8]);
	});

	it('keeps page 1 at the base path', () => {
		expect(pagePath('/blog', 1)).toBe('/blog');
		expect(pagePath('/blog', 2)).toBe('/blog/page/2');
	});

	it('builds a distinct title for later pages', () => {
		expect(pagedTitle('Blog', 'Page {page} of {total}', 2, 3)).toBe('Blog · Page 2 of 3');
	});
});

describe('padPage', () => {
	it('pads to two digits and keeps longer numbers', () => {
		expect(padPage(2)).toBe('02');
		expect(padPage(12)).toBe('12');
	});
});

describe('pageBounds', () => {
	it('returns the half-open index range of a 1-based page', () => {
		expect(pageBounds(1, 3)).toEqual([0, 3]);
		expect(pageBounds(2, 3)).toEqual([3, 6]);
	});
});
