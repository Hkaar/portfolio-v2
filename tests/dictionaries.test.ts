import { describe, expect, it } from 'vitest';
import en from '../src/lib/i18n/en.json';
import id from '../src/lib/i18n/id.json';

type Dict = Record<string, unknown>;

/** Dotted key → string value for every leaf of a nested dictionary. */
function leaves(dict: Dict, prefix = ''): Map<string, string> {
	const out = new Map<string, string>();
	for (const [key, value] of Object.entries(dict)) {
		const path = prefix ? `${prefix}.${key}` : key;
		if (typeof value === 'string') out.set(path, value);
		else for (const [inner, text] of leaves(value as Dict, path)) out.set(inner, text);
	}
	return out;
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('dictionaries', () => {
	const enLeaves = leaves(en);
	const idLeaves = leaves(id);

	it('have identical keys in en and id', () => {
		expect([...idLeaves.keys()].sort()).toEqual([...enLeaves.keys()].sort());
	});

	it('use the same placeholders in each locale', () => {
		for (const [key, text] of enLeaves) {
			expect(placeholders(idLeaves.get(key) ?? ''), key).toEqual(placeholders(text));
		}
	});

	it('have no empty strings', () => {
		for (const [key, text] of [...enLeaves, ...idLeaves]) {
			expect(text.trim(), key).not.toBe('');
		}
	});
});
