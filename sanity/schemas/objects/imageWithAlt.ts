import { defineField, defineType } from 'sanity';

export const imageWithAlt = defineType({
	name: 'imageWithAlt',
	title: 'Image',
	type: 'object',
	fields: [
		defineField({
			name: 'image',
			title: 'Image',
			type: 'image',
			options: { hotspot: true },
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'alt',
			title: 'Alt text',
			type: 'localeString',
			validation: (rule) => rule.required(),
		}),
	],
	preview: {
		select: { media: 'image', title: 'alt.en' },
		prepare({ media, title }) {
			return { media, title: title || 'Image without alt text' };
		},
	},
});
