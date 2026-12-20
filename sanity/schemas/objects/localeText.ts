import { defineField, defineType } from 'sanity';

export const localeText = defineType({
	name: 'localeText',
	title: 'Localized text (multi-line)',
	type: 'object',
	fieldsets: [{ name: 'locales', title: 'Languages', options: { columns: 2 } }],
	fields: [
		defineField({
			name: 'en',
			title: 'English',
			type: 'text',
			rows: 3,
			fieldset: 'locales',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'id',
			title: 'Indonesian (falls back to English)',
			type: 'text',
			rows: 3,
			fieldset: 'locales',
		}),
	],
});
