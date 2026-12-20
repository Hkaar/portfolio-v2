import { defineField, defineType } from 'sanity';

export const localeString = defineType({
	name: 'localeString',
	title: 'Localized text',
	type: 'object',
	fieldsets: [{ name: 'locales', title: 'Languages', options: { columns: 2 } }],
	fields: [
		defineField({
			name: 'en',
			title: 'English',
			type: 'string',
			fieldset: 'locales',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'id',
			title: 'Indonesian (falls back to English)',
			type: 'string',
			fieldset: 'locales',
		}),
	],
});
