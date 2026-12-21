import { describe, expect, it } from 'vitest';
import { mapExperience } from '../src/lib/sanity/mappers.ts';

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
