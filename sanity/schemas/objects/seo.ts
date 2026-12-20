import { defineField, defineType } from 'sanity';

export const seo = defineType({
	name: 'seo',
	title: 'SEO',
	type: 'object',
	fields: [
		defineField({ name: 'title', title: 'Title', type: 'string' }),
		defineField({
			name: 'description',
			title: 'Description',
			type: 'text',
			rows: 3,
			validation: (rule) => rule.max(200),
		}),
		defineField({
			name: 'ogImage',
			title: 'OG image',
			type: 'image',
			description: 'Optional. Alt text is not required here; the page title is used instead.',
		}),
	],
});
