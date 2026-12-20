import { defineField, defineType } from 'sanity';

export const logoPair = defineType({
	name: 'logoPair',
	title: 'Logo',
	type: 'object',
	description:
		'Upload at least one variant. The site uses the other one when a variant is missing.',
	fields: [
		defineField({ name: 'light', title: 'Light background', type: 'image' }),
		defineField({ name: 'dark', title: 'Dark background', type: 'image' }),
	],
	validation: (rule) =>
		rule.custom((value) =>
			value?.light || value?.dark ? true : 'Upload at least one logo variant',
		),
});
