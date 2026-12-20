import { defineField } from 'sanity';
import { defineSection } from './common';

export const educationSection = defineSection('educationSection', 'Education', [
	defineField({
		name: 'limit',
		title: 'Latest items',
		type: 'number',
		initialValue: 3,
		validation: (rule) => rule.integer().min(1),
	}),
]);
