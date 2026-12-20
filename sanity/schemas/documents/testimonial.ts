import { CommentIcon } from '@sanity/icons/Comment';
import { defineField, defineType } from 'sanity';

export const testimonial = defineType({
	name: 'testimonial',
	title: 'Testimonial',
	type: 'document',
	icon: CommentIcon,
	fields: [
		defineField({
			name: 'quote',
			title: 'Quote',
			type: 'localeText',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'author',
			title: 'Author',
			type: 'string',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'authorRole',
			title: 'Author role',
			type: 'localeString',
		}),
		defineField({
			name: 'organization',
			title: 'Organization',
			type: 'reference',
			to: [{ type: 'organization' }],
		}),
		defineField({
			name: 'avatar',
			title: 'Avatar',
			type: 'imageWithAlt',
		}),
		defineField({
			name: 'project',
			title: 'Related project',
			type: 'reference',
			to: [{ type: 'project' }],
		}),
		defineField({
			name: 'published',
			title: 'Published',
			type: 'boolean',
			initialValue: false,
		}),
	],
	preview: {
		select: { title: 'author', subtitle: 'organization.name', media: 'avatar.image' },
	},
});
