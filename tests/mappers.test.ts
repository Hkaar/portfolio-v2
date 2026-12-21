import { describe, expect, it } from 'vitest';
import { getUi } from '../src/lib/i18n/index.ts';
import { mapExperience, mapStats } from '../src/lib/sanity/mappers.ts';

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

describe('mapExperience', () => {
	const entry = (n: number, company: { name: string; url?: string } | null = null) => ({
		_id: `exp-${n}`,
		role: { en: `Role ${n}`, id: `Peran ${n}` },
		company,
		location: null,
		startDate: '2020-01-01',
		endDate: null,
		bullets: [{ en: 'Did a thing.', id: 'Melakukan sesuatu.' }],
	});

	it('applies the limit', () => {
		const items = mapExperience({ limit: 3, items: [1, 2, 3, 4, 5].map((n) => entry(n)) }, 'en');
		expect(items).toHaveLength(3);
	});

	it('maps the company name and website', () => {
		const [item] = mapExperience(
			{ items: [entry(1, { name: 'Acme', url: 'https://acme.test' })] },
			'en',
		)!;
		expect(item).toMatchObject({ company: 'Acme', companyUrl: 'https://acme.test' });
	});

	it('maps a missing company to nulls', () => {
		const [item] = mapExperience({ items: [entry(1)] }, 'en')!;
		expect(item).toMatchObject({ company: null, companyUrl: null });
	});

	it('returns null without items', () => {
		expect(mapExperience({ items: [] }, 'en')).toBeNull();
	});
});
