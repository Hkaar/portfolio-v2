import { defineField } from 'sanity';
import { defineSection } from './common';

export const skillsSection = defineSection('skillsSection', 'Skills', [
	defineField({
		name: 'onlyFeatured',
		title: 'Only featured skills',
		type: 'boolean',
		initialValue: false,
	}),
]);
