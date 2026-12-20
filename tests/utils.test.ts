import { describe, expect, it } from 'vitest';
import { cn } from '../src/lib/utils.ts';

describe('cn', () => {
	it('merges conflicting tailwind classes, last wins', () => {
		expect(cn('px-2', 'px-4')).toBe('px-4');
	});
	it('drops falsy values', () => {
		const skip = Boolean(0);
		expect(cn('a', skip, undefined, 'c')).toBe('a c');
	});
});
