import { defineField, defineType } from 'sanity';

export const link = defineType({
	name: 'link',
	title: 'Link',
	type: 'object',
	fields: [
		defineField({
			name: 'label',
			title: 'Label',
			type: 'localeString',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'url',
			title: 'URL',
			type: 'url',
			description: 'Absolute https URL, a relative path, or mailto:',
			validation: (rule) =>
				rule.required().uri({ allowRelative: true, scheme: ['http', 'https', 'mailto'] }),
		}),
		defineField({
			name: 'kind',
			title: 'Kind',
			type: 'string',
			initialValue: 'other',
			options: {
				list: [
					{ title: 'Live', value: 'live' },
					{ title: 'Repository', value: 'repo' },
					{ title: 'Case study', value: 'case' },
					{ title: 'Other', value: 'other' },
				],
				layout: 'radio',
			},
		}),
	],
	preview: {
		select: { title: 'label.en', subtitle: 'url' },
	},
});
