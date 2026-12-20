import { DocumentIcon } from '@sanity/icons/Document';
import { defineArrayMember, defineField, defineType } from 'sanity';

const RESUME_SECTIONS = [
	'summary',
	'experience',
	'education',
	'skills',
	'achievements',
	'projects',
];

export const resume = defineType({
	name: 'resume',
	title: 'Resume',
	type: 'document',
	icon: DocumentIcon,
	fields: [
		defineField({
			name: 'useOverride',
			title: 'Use uploaded PDF instead of generated resume',
			type: 'boolean',
			initialValue: false,
		}),
		defineField({
			name: 'overrideFile',
			title: 'Uploaded PDF',
			type: 'object',
			hidden: ({ parent }) => !parent?.useOverride,
			fields: [
				defineField({
					name: 'en',
					title: 'English PDF',
					type: 'file',
					options: { accept: 'application/pdf' },
				}),
				defineField({
					name: 'id',
					title: 'Indonesian PDF',
					type: 'file',
					options: { accept: 'application/pdf' },
				}),
			],
		}),
		defineField({
			name: 'includeSections',
			title: 'Generated resume sections',
			type: 'array',
			initialValue: RESUME_SECTIONS.filter((section) => section !== 'projects'),
			of: [
				defineArrayMember({
					type: 'string',
					options: {
						list: RESUME_SECTIONS.map((value) => ({ title: value, value })),
					},
				}),
			],
		}),
	],
	preview: {
		prepare: () => ({ title: 'Resume' }),
	},
});
