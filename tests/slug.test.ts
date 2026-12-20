import { describe, expect, it } from 'vitest';
import { slugify } from '../src/lib/slug.ts';

describe('slugify', () => {
	it('lowercases and joins words with dashes', () => {
		expect(slugify('Design Systems')).toBe('design-systems');
	});

	it('folds diacritics and drops punctuation', () => {
		expect(slugify('Café & Crème — Notes!')).toBe('cafe-creme-notes');
	});

	it('trims leading and trailing separators', () => {
		expect(slugify('  --Hello  world--  ')).toBe('hello-world');
	});
});
