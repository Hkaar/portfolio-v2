import { describe, expect, it } from 'vitest';
import { buildResumeModel, type ResumeData } from '../src/lib/resume/model.ts';

const base: ResumeData = {
	settings: {
		name: 'Hkaar',
		title: { en: 'Engineer', id: 'Insinyur' },
		shortBio: { en: 'Builds things.', id: 'Membangun.' },
		location: 'Jakarta',
		email: 'hi@example.com',
		socials: [{ platform: 'GitHub', url: 'https://github.com/x' }],
	},
	resume: { useOverride: false, includeSections: null, overrideFile: null },
	experience: [
		{
			_id: 'a',
			role: { en: 'Old role', id: null },
			company: { name: 'Old Co' },
			location: null,
			startDate: '2019-01',
			endDate: '2020-06',
			bullets: [{ en: 'Did x', id: null }],
		},
		{
			_id: 'b',
			role: { en: 'New role', id: null },
			company: { name: 'New Co' },
			location: null,
			startDate: '2021-03',
			endDate: null,
			bullets: [],
		},
	],
	education: [],
	achievements: [],
	skills: [],
	projects: [
		{
			_id: 'p',
			slug: 'thing',
			title: { en: 'Thing', id: null },
			summary: { en: 'A thing', id: null },
			role: null,
			year: 2024,
			stack: [],
			type: null,
			featured: false,
			cover: null,
		},
	],
};

describe('buildResumeModel', () => {
	it('excludes projects by default, matching the schema default', () => {
		const model = buildResumeModel(base, 'en');
		expect(model.sections.projects).toBeUndefined();
		expect(model.sections.summary).toBe('Builds things.');
	});

	it('respects includeSections when set', () => {
		const model = buildResumeModel(
			{
				...base,
				resume: { useOverride: false, includeSections: ['projects'], overrideFile: null },
			},
			'en',
		);
		expect(model.sections.projects).toHaveLength(1);
		expect(model.sections.experience).toBeUndefined();
		expect(model.sections.summary).toBeUndefined();
	});

	it('lists experience newest first', () => {
		const model = buildResumeModel(base, 'en');
		expect(model.sections.experience?.map((e) => e.role)).toEqual(['New role', 'Old role']);
	});

	it('labels a current role with the localized "present" word', () => {
		const en = buildResumeModel(base, 'en').sections.experience?.[0];
		const id = buildResumeModel(base, 'id').sections.experience?.[0];
		expect(en?.current).toBe(true);
		expect(en?.endLabel).toBe('Present');
		expect(id?.endLabel).toBe('Sekarang');
	});

	it('builds project hrefs as absolute URLs under the locale when a site is given', () => {
		const model = buildResumeModel(
			{
				...base,
				resume: { useOverride: false, includeSections: ['projects'], overrideFile: null },
			},
			'id',
			new URL('https://hkaar.example/'),
		);
		expect(model.sections.projects?.[0]?.href).toBe('https://hkaar.example/id/projects/thing');
	});
});
