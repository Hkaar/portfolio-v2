import { defineArrayMember, defineField } from 'sanity';
import { defineSection } from './common';

export const featuredProjectsSection = defineSection(
	'featuredProjectsSection',
	'Featured projects',
	[
		defineField({
			name: 'layout',
			title: 'Layout',
			type: 'string',
			initialValue: 'stack',
			options: {
				list: [
					{ title: 'Stack', value: 'stack' },
					{ title: 'Grid', value: 'grid' },
				],
				layout: 'radio',
			},
		}),
		defineField({
			name: 'projects',
			title: 'Hand-picked projects',
			type: 'array',
			description: 'Leave empty to show the featured projects.',
			of: [defineArrayMember({ type: 'reference', to: [{ type: 'project' }] })],
		}),
		defineField({
			name: 'limit',
			title: 'Maximum projects',
			type: 'number',
			initialValue: 6,
			validation: (rule) => rule.integer().min(1),
		}),
	],
);
