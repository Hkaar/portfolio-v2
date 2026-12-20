import { TagIcon } from '@sanity/icons/Tag';
import { orderRankField } from '@sanity/orderable-document-list';
import { defineField, defineType } from 'sanity';

export const skillCategory = defineType({
	name: 'skillCategory',
	title: 'Skill category',
	type: 'document',
	icon: TagIcon,
	fields: [
		orderRankField({ type: 'skillCategory' }),
		defineField({
			name: 'title',
			title: 'Title',
			type: 'localeString',
			validation: (rule) => rule.required(),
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
		select: { title: 'title.en' },
	},
});
