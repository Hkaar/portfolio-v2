import { BookIcon } from '@sanity/icons/Book';
import { defineField, defineType } from 'sanity';

export const education = defineType({
	name: 'education',
	title: 'Education',
	type: 'document',
	icon: BookIcon,
	fields: [
		defineField({
			name: 'degree',
			title: 'Degree',
			type: 'localeString',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'institution',
			title: 'Institution',
			type: 'reference',
			to: [{ type: 'organization' }],
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'startYear',
			title: 'Start year',
			type: 'number',
			validation: (rule) => rule.required().integer().min(1950).max(2100),
		}),
		defineField({
			name: 'endYear',
			title: 'End year',
			type: 'number',
			description: 'Leave empty if still studying.',
			validation: (rule) =>
				rule.integer().custom((value, context) => {
					const start = context.document?.startYear as number | undefined;
					if (value == null || start == null) return true;
					return value >= start || 'End year must be on or after the start year';
				}),
		}),
		defineField({
			name: 'note',
			title: 'Note',
			type: 'localeString',
		}),
	],
	orderings: [
		{
			title: 'Start year, newest first',
			name: 'startYearDesc',
			by: [{ field: 'startYear', direction: 'desc' }],
		},
	],
	preview: {
		select: { title: 'degree.en', institution: 'institution.name', subtitle: 'startYear' },
		prepare: ({ title, institution, subtitle }) => ({
			title: title ?? 'Untitled degree',
			subtitle: [institution, subtitle].filter(Boolean).join(' · '),
		}),
	},
});
