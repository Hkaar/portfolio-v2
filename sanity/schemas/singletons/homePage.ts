import { HomeIcon } from '@sanity/icons/Home';
import { defineArrayMember, defineField, defineType } from 'sanity';

const SECTION_TYPES = [
	'heroSection',
	'statusSection',
	'aboutSection',
	'featuredProjectsSection',
	'logosSection',
	'statsSection',
	'skillsSection',
	'experienceSection',
	'educationSection',
	'achievementsSection',
	'githubSection',
	'testimonialsSection',
	'latestPostsSection',
	'contactCtaSection',
];

export const homePage = defineType({
	name: 'homePage',
	title: 'Home page',
	type: 'document',
	icon: HomeIcon,
	fields: [
		defineField({
			name: 'sections',
			title: 'Sections',
			type: 'array',
			description: 'Order here is the order on the page.',
			of: SECTION_TYPES.map((type) => defineArrayMember({ type })),
		}),
		defineField({ name: 'seo', title: 'SEO', type: 'seo' }),
	],
	preview: {
		prepare: () => ({ title: 'Home page' }),
	},
});
