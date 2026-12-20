import { defineField } from 'sanity';
import { defineSection } from './common';

export const aboutSection = defineSection('aboutSection', 'About', [
	defineField({ name: 'ctaLabel', title: 'Button label', type: 'localeString' }),
]);
