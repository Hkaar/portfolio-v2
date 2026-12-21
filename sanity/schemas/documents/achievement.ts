import { StarIcon } from '@sanity/icons/Star';
import { defineField, defineType } from 'sanity';

export const achievement = defineType({
	name: 'achievement',
	title: 'Achievement',
	type: 'document',
	icon: StarIcon,
	fields: [
		defineField({
			name: 'title',
			title: 'Title',
			type: 'localeString',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'issuer',
			title: 'Issuer',
			type: 'string',
		}),
		defineField({
			name: 'date',
			title: 'Date',
			type: 'date',
			options: { dateFormat: 'YYYY-MM' },
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'description',
			title: 'Description',
			type: 'localeText',
		}),
		defineField({
			name: 'highlighted',
			title: 'Highlighted',
			description: 'Highlighted achievements are listed first on the home page.',
			type: 'boolean',
			initialValue: false,
		}),
		defineField({
			name: 'link',
			title: 'Link',
			type: 'link',
		}),
	],
	orderings: [
		{
			title: 'Date, newest first',
			name: 'dateDesc',
			by: [{ field: 'date', direction: 'desc' }],
		},
	],
	preview: {
		select: { title: 'title.en', subtitle: 'issuer' },
	},
});
