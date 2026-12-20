import { defineField, defineType } from 'sanity';

export const localeBlock = defineType({
	name: 'localeBlock',
	title: 'Localized rich text',
	type: 'object',
	fieldsets: [{ name: 'locales', title: 'Languages', options: { columns: 2 } }],
	fields: [
		defineField({
			name: 'en',
			title: 'English',
			type: 'portableText',
			fieldset: 'locales',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'id',
			title: 'Indonesian (falls back to English)',
			type: 'portableText',
			fieldset: 'locales',
		}),
	],
});
