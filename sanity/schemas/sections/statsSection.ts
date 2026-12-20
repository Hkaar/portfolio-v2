import { defineField } from 'sanity';
import { defineSection } from './common';

export const statsSection = defineSection('statsSection', 'Stats', [
	defineField({
		name: 'mode',
		title: 'Source',
		type: 'string',
		initialValue: 'computed',
		description: 'Computed: projects shipped and years of experience. Manual: the metrics below.',
		options: {
			list: [
				{ title: 'Computed', value: 'computed' },
				{ title: 'Manual', value: 'manual' },
			],
			layout: 'radio',
		},
	}),
	defineField({
		name: 'metrics',
		title: 'Metrics',
		type: 'array',
		of: [{ type: 'metric' }],
		hidden: ({ parent }) => parent?.mode !== 'manual',
	}),
]);
