import { describe, expect, it } from 'vitest';
import { getUi } from '../src/lib/i18n/index.ts';
import { mapLogos, mapStats } from '../src/lib/sanity/mappers.ts';

const NOW = new Date('2026-12-20T00:00:00Z');

describe('mapStats', () => {
	it('derives years of experience from the earliest start date', () => {
		const metrics = mapStats(
			{ mode: 'computed', computed: { shipped: 0, firstStart: '2020-03-01' } },
			'en',
			NOW,
		);
		expect(metrics).toEqual([{ value: '6+', label: getUi('en').stats.years }]);
	});

	it('omits the shipped metric when no projects exist', () => {
		const metrics = mapStats(
			{ mode: 'computed', computed: { shipped: 0, firstStart: null } },
			'en',
			NOW,
		);
		expect(metrics).toBeNull();
	});

	it('uses manual metrics with the label in the requested locale', () => {
		const metrics = mapStats(
			{
				mode: 'manual',
				metrics: [{ value: '40', label: { en: 'Clients', id: 'Klien' } }],
			},
			'id',
			NOW,
		);
		expect(metrics).toEqual([{ value: '40', label: 'Klien' }]);
	});
});

describe('mapLogos', () => {
	it('returns null when no organization is shown in the logo grid', () => {
		expect(mapLogos([])).toBeNull();
		expect(mapLogos(null)).toBeNull();
	});
});
