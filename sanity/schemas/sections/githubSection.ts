import { defineField } from 'sanity';
import { defineSection } from './common';

export const githubSection = defineSection('githubSection', 'GitHub', [
	defineField({
		name: 'username',
		title: 'GitHub username',
		type: 'string',
		validation: (rule) => rule.required(),
	}),
	defineField({
		name: 'showLanguages',
		title: 'Show top languages',
		type: 'boolean',
		initialValue: true,
	}),
]);
