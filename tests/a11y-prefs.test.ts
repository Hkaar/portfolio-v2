import { describe, expect, it } from 'vitest';
import { parseA11yPrefs } from '../src/lib/a11y/prefs.ts';

describe('parseA11yPrefs', () => {
	it('keeps known keys with allowed values', () => {
		expect(parseA11yPrefs('{"text":"2","contrast":"on"}')).toEqual({ text: '2', contrast: 'on' });
	});

	it('keeps both motion choices', () => {
		expect(parseA11yPrefs('{"motion":"full"}')).toEqual({ motion: 'full' });
		expect(parseA11yPrefs('{"motion":"reduced"}')).toEqual({ motion: 'reduced' });
	});

	it('drops unknown keys and disallowed values', () => {
		expect(parseA11yPrefs('{"text":"9","bogus":"on","contrast":"off"}')).toEqual({});
	});

	it('returns no preferences for bad JSON, non-objects or missing storage', () => {
		expect(parseA11yPrefs('not json')).toEqual({});
		expect(parseA11yPrefs('"on"')).toEqual({});
		expect(parseA11yPrefs('null')).toEqual({});
		expect(parseA11yPrefs(null)).toEqual({});
	});
});
