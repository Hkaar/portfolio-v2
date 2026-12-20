import { describe, expect, it } from 'vitest';
import {
	alternates,
	interpolate,
	localeFromPath,
	localePath,
	stripLocale,
	t,
	tBlock,
} from '../src/lib/i18n/index.ts';

describe('t', () => {
	it('returns the requested locale', () => {
		expect(t({ en: 'Hello', id: 'Halo' }, 'id')).toBe('Halo');
	});

	it('falls back to English when the locale value is empty', () => {
		expect(t({ en: 'Hello', id: '' }, 'id')).toBe('Hello');
	});

	it('returns an empty string for a missing field', () => {
		expect(t(null, 'en')).toBe('');
	});
});

describe('tBlock', () => {
	it('falls back to English when the locale array is empty', () => {
		const en = [{ _type: 'block' }];
		expect(tBlock({ en, id: [] }, 'id')).toBe(en);
	});
});

describe('localePath', () => {
	it('leaves the default locale unprefixed', () => {
		expect(localePath('/projects', 'en')).toBe('/projects');
	});

	it('prefixes other locales, including the home page', () => {
		expect(localePath('/projects', 'id')).toBe('/id/projects');
		expect(localePath('/', 'id')).toBe('/id/');
	});
});

describe('localeFromPath and stripLocale', () => {
	it('treats only a whole /id segment as the locale', () => {
		expect(localeFromPath('/idea')).toBe('en');
		expect(stripLocale('/idea')).toBe('/idea');
	});

	it('strips the prefix and keeps the rest of the path', () => {
		expect(localeFromPath('/id/projects/x')).toBe('id');
		expect(stripLocale('/id/projects/x')).toBe('/projects/x');
		expect(stripLocale('/id')).toBe('/');
	});
});

describe('interpolate', () => {
	it('keeps a placeholder with no value visible', () => {
		expect(interpolate('{name} © {year}', { year: 2026 })).toBe('{name} © 2026');
	});
});

describe('alternates', () => {
	it('uses the per-locale path and marks the default locale as x-default', () => {
		const links = alternates({ en: '/projects/a', id: '/proyek/b' }, new URL('https://x.test'));
		expect(links).toEqual([
			{ hreflang: 'en', href: 'https://x.test/projects/a' },
			{ hreflang: 'id', href: 'https://x.test/id/proyek/b' },
			{ hreflang: 'x-default', href: 'https://x.test/projects/a' },
		]);
	});
});
