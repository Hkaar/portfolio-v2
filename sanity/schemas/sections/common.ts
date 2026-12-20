import { defineField, defineType, type FieldDefinition } from 'sanity';

const commonFields: FieldDefinition[] = [
	defineField({
		name: 'enabled',
		title: 'Enabled',
		type: 'boolean',
		initialValue: true,
	}),
	defineField({
		name: 'anchorId',
		title: 'Anchor ID',
		type: 'string',
		description: 'Used for #links, for example "work". Lowercase letters, digits and dashes.',
		validation: (rule) =>
			rule
				.regex(/^[a-z][a-z0-9-]*$/, { name: 'anchor id' })
				.error('Start with a letter; use only lowercase letters, digits and dashes'),
	}),
	defineField({
		name: 'heading',
		title: 'Heading override',
		type: 'localeString',
	}),
];

/** Builds a home page section object with the shared `enabled`, `anchorId` and `heading` fields. */
export function defineSection(name: string, title: string, fields: FieldDefinition[] = []) {
	return defineType({
		name,
		title,
		type: 'object',
		fields: [...commonFields, ...fields],
	});
}
