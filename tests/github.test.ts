import { describe, expect, it } from 'vitest';
import { bucketContributions, topLanguages } from '../src/lib/github.ts';

describe('bucketContributions', () => {
	it('maps commit counts to the 0–4 legend levels', () => {
		expect([0, 1, 3, 4, 6, 7, 9, 10, 50].map(bucketContributions)).toEqual([
			0, 1, 1, 2, 2, 3, 3, 4, 4,
		]);
	});
});

describe('topLanguages', () => {
	it('aggregates sizes across repos and keeps shares within 100%', () => {
		const repos = [
			[
				{ size: 600, node: { name: 'TypeScript', color: '#3178c6' } },
				{ size: 400, node: { name: 'CSS', color: '#563d7c' } },
			],
			[
				{ size: 300, node: { name: 'TypeScript', color: '#3178c6' } },
				{ size: 700, node: { name: 'Go', color: null } },
			],
		];
		const langs = topLanguages(repos, 5);
		expect(langs.map((l) => l.name)).toEqual(['TypeScript', 'Go', 'CSS']);
		expect(langs[0]).toEqual({ name: 'TypeScript', color: '#3178c6', percent: 45 });
		const sum = langs.reduce((acc, l) => acc + l.percent, 0);
		expect(sum).toBeLessThanOrEqual(100);
	});

	it('returns an empty list when there is no language data', () => {
		expect(topLanguages([])).toEqual([]);
	});
});
