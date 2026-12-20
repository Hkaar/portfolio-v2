import { CaseIcon } from '@sanity/icons/Case';
import { defineArrayMember, defineField, defineType } from 'sanity';

export const experience = defineType({
	name: 'experience',
	title: 'Experience',
	type: 'document',
	icon: CaseIcon,
	fields: [
		defineField({
			name: 'role',
			title: 'Role',
			type: 'localeString',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'company',
			title: 'Company',
			type: 'reference',
			to: [{ type: 'organization' }],
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'location',
			title: 'Location',
			type: 'string',
		}),
		defineField({
			name: 'startDate',
			title: 'Start date',
			type: 'date',
			options: { dateFormat: 'YYYY-MM' },
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'endDate',
			title: 'End date',
			type: 'date',
			description: 'Leave empty for a current role.',
			options: { dateFormat: 'YYYY-MM' },
			validation: (rule) =>
				rule.custom((value, context) => {
					const start = (context.document?.startDate as string | undefined) ?? '';
					if (!value || !start) return true;
					return String(value) >= start || 'End date must be on or after the start date';
				}),
		}),
		defineField({
			name: 'bullets',
			title: 'Highlights',
			type: 'array',
			of: [defineArrayMember({ type: 'localeString' })],
		}),
		defineField({
			name: 'featured',
			title: 'Featured',
			type: 'boolean',
			initialValue: false,
		}),
	],
	orderings: [
		{
			title: 'Start date, newest first',
			name: 'startDateDesc',
			by: [{ field: 'startDate', direction: 'desc' }],
		},
	],
	preview: {
		select: { title: 'role.en', company: 'company.name', subtitle: 'startDate' },
		prepare: ({ title, company, subtitle }) => ({
			title: title ?? 'Untitled role',
			subtitle: [company, subtitle].filter(Boolean).join(' · '),
		}),
	},
});
