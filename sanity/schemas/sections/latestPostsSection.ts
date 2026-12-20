import { defineField } from 'sanity';
import { defineSection } from './common';

export const latestPostsSection = defineSection('latestPostsSection', 'Latest posts', [
	defineField({
		name: 'limit',
		title: 'Latest posts',
		type: 'number',
		initialValue: 3,
		validation: (rule) => rule.integer().min(1),
	}),
]);
