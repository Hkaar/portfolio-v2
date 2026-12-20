import { OlistIcon } from '@sanity/icons/Olist';
import { orderRankField } from '@sanity/orderable-document-list';
import { defineArrayMember, defineField, defineType } from 'sanity';

export const project = defineType({
	name: 'project',
	title: 'Project',
	type: 'document',
	icon: OlistIcon,
	groups: [
		{ name: 'content', title: 'Content', default: true },
		{ name: 'media', title: 'Media' },
		{ name: 'meta', title: 'Meta' },
		{ name: 'seo', title: 'SEO' },
	],
	fields: [
		orderRankField({ type: 'project' }),
		defineField({
			name: 'title',
			title: 'Title',
			type: 'localeString',
			group: 'content',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'slug',
			title: 'Slug',
			type: 'slug',
			group: 'content',
			options: { source: (doc) => (doc.title as { en?: string } | undefined)?.en ?? '' },
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'summary',
			title: 'Summary',
			type: 'localeText',
			group: 'content',
		}),
		defineField({
			name: 'type',
			title: 'Type',
			type: 'string',
			group: 'meta',
			options: {
				list: [
					{ title: 'Product', value: 'product' },
					{ title: 'Client', value: 'client' },
					{ title: 'Side project', value: 'side' },
					{ title: 'School', value: 'school' },
				],
				layout: 'radio',
			},
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'role',
			title: 'Role',
			type: 'localeString',
			group: 'meta',
		}),
		defineField({
			name: 'year',
			title: 'Year',
			type: 'number',
			group: 'meta',
			validation: (rule) => rule.integer().min(2000).max(2100),
		}),
		defineField({
			name: 'company',
			title: 'Company',
			type: 'reference',
			to: [{ type: 'organization' }],
			group: 'meta',
		}),
		defineField({
			name: 'stack',
			title: 'Stack',
			type: 'array',
			group: 'meta',
			of: [defineArrayMember({ type: 'reference', to: [{ type: 'skill' }] })],
		}),
		defineField({
			name: 'featured',
			title: 'Featured',
			type: 'boolean',
			group: 'meta',
			initialValue: false,
		}),
		defineField({
			name: 'cover',
			title: 'Cover image',
			type: 'imageWithAlt',
			group: 'media',
		}),
		defineField({
			name: 'heroVideo',
			title: 'Hero video',
			type: 'file',
			group: 'media',
			options: { accept: 'video/*' },
		}),
		defineField({
			name: 'gallery',
			title: 'Gallery',
			type: 'array',
			group: 'media',
			of: [defineArrayMember({ type: 'imageWithAlt' })],
		}),
		defineField({
			name: 'links',
			title: 'Links',
			type: 'array',
			group: 'meta',
			of: [defineArrayMember({ type: 'link' })],
		}),
		defineField({
			name: 'metrics',
			title: 'Metrics',
			type: 'array',
			group: 'meta',
			of: [defineArrayMember({ type: 'metric' })],
		}),
		defineField({
			name: 'body',
			title: 'Body',
			type: 'localeBlock',
			group: 'content',
		}),
		defineField({
			name: 'seo',
			title: 'SEO',
			type: 'seo',
			group: 'seo',
		}),
	],
	orderings: [
		{
			title: 'Manual order',
			name: 'orderRankAsc',
			by: [{ field: 'orderRank', direction: 'asc' }],
		},
	],
	preview: {
		select: { title: 'title.en', subtitle: 'type', media: 'cover.image' },
		prepare: ({ title, subtitle, media }) => ({
			title: title ?? 'Untitled project',
			subtitle,
			media,
		}),
	},
});
