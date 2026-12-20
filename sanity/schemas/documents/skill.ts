import { OlistIcon } from '@sanity/icons/Olist';
import { orderRankField } from '@sanity/orderable-document-list';
import { defineField, defineType } from 'sanity';

export const skill = defineType({
	name: 'skill',
	title: 'Skill',
	type: 'document',
	icon: OlistIcon,
	fields: [
		orderRankField({ type: 'skill' }),
		defineField({
			name: 'name',
			title: 'Name',
			type: 'string',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'slug',
			title: 'Slug',
			type: 'slug',
			options: { source: 'name' },
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'category',
			title: 'Category',
			type: 'reference',
			to: [{ type: 'skillCategory' }],
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'icon',
			title: 'Icon',
			type: 'string',
			description: 'Icon key from the site icon set, for example "typescript".',
		}),
		defineField({
			name: 'featured',
			title: 'Featured',
			type: 'boolean',
			initialValue: false,
		}),
		defineField({
			name: 'years',
			title: 'Years of experience',
			type: 'number',
			validation: (rule) => rule.min(0).max(60),
		}),
		defineField({
			name: 'note',
			title: 'Note',
			type: 'localeString',
		}),
	],
	orderings: [
		{
			title: 'Manual order',
			name: 'orderRankAsc',
			by: [{ field: 'orderRank', direction: 'asc' }],
		},
	],
	preview: {
		select: { title: 'name', subtitle: 'category.title.en' },
	},
});
