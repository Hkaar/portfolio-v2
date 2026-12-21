import { describe, expect, it } from 'vitest';
import { pageBounds, pageCount } from '../src/lib/pagination.ts';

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

describe('pageBounds', () => {
	it('returns the half-open index range of a 1-based page', () => {
		expect(pageBounds(1, 3)).toEqual([0, 3]);
		expect(pageBounds(2, 3)).toEqual([3, 6]);
	});
});
