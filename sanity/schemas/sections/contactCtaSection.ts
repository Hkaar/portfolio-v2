import { defineField } from 'sanity';
import { defineSection } from './common';

export const contactCtaSection = defineSection('contactCtaSection', 'Contact call to action', [
	defineField({ name: 'text', title: 'Text', type: 'localeText' }),
	defineField({ name: 'buttonLabel', title: 'Button label', type: 'localeString' }),
]);
