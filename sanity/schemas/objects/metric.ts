import { defineField, defineType } from 'sanity';

export const metric = defineType({
	name: 'metric',
	title: 'Metric',
	type: 'object',
	fields: [
		defineField({
			name: 'value',
			title: 'Value',
			type: 'string',
			description: 'For example "40%" or "12k".',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'label',
			title: 'Label',
			type: 'localeString',
			validation: (rule) => rule.required(),
		}),
	],
	preview: {
		select: { title: 'label.en', subtitle: 'value' },
	},
});
