import { defineField, defineType } from 'sanity';

export const organization = defineType({
	name: 'organization',
	title: 'Organization',
	type: 'document',
	fields: [
		defineField({
			name: 'name',
			title: 'Name',
			type: 'string',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'logo',
			title: 'Logo',
			type: 'logoPair',
		}),
		defineField({
			name: 'url',
			title: 'Website',
			type: 'url',
			validation: (rule) => rule.uri({ scheme: ['https'] }),
		}),
		defineField({
			name: 'showInLogoGrid',
			title: 'Show in logo grid',
			type: 'boolean',
			initialValue: false,
		}),
	],
	preview: {
		select: { title: 'name', media: 'logo.light' },
	},
});
