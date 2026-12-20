import { defineField } from 'sanity';
import { defineSection } from './common';

export const achievementsSection = defineSection('achievementsSection', 'Achievements', [
	defineField({
		name: 'limit',
		title: 'Latest items',
		type: 'number',
		initialValue: 3,
		validation: (rule) => rule.integer().min(1),
	}),
]);
