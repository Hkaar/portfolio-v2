import { defineArrayMember, defineField, defineType } from 'sanity';

export const portableText = defineType({
	name: 'portableText',
	title: 'Rich text',
	type: 'array',
	of: [
		defineArrayMember({
			type: 'block',
			styles: [
				{ title: 'Normal', value: 'normal' },
				{ title: 'Heading 2', value: 'h2' },
				{ title: 'Heading 3', value: 'h3' },
				{ title: 'Heading 4', value: 'h4' },
				{ title: 'Quote', value: 'blockquote' },
			],
			lists: [
				{ title: 'Bullet', value: 'bullet' },
				{ title: 'Numbered', value: 'number' },
			],
			marks: {
				decorators: [
					{ title: 'Strong', value: 'strong' },
					{ title: 'Emphasis', value: 'em' },
					{ title: 'Code', value: 'code' },
				],
				annotations: [
					{
						name: 'link',
						type: 'object',
						title: 'Link',
						fields: [
							defineField({
								name: 'href',
								title: 'URL',
								type: 'url',
								validation: (rule) =>
									rule.uri({ allowRelative: true, scheme: ['http', 'https', 'mailto'] }),
							}),
						],
					},
				],
			},
		}),
		defineArrayMember({ type: 'imageBlock' }),
		defineArrayMember({ type: 'galleryBlock' }),
		defineArrayMember({ type: 'codeBlock' }),
		defineArrayMember({ type: 'calloutBlock' }),
		defineArrayMember({ type: 'metricRowBlock' }),
		defineArrayMember({ type: 'beforeAfterBlock' }),
	],
});

export const imageBlock = defineType({
	name: 'imageBlock',
	title: 'Image',
	type: 'object',
	fields: [
		defineField({
			name: 'image',
			title: 'Image',
			type: 'imageWithAlt',
			validation: (rule) => rule.required(),
		}),
		defineField({ name: 'caption', title: 'Caption', type: 'localeString' }),
	],
	preview: { select: { media: 'image.image', title: 'caption.en' } },
});

export const galleryBlock = defineType({
	name: 'galleryBlock',
	title: 'Gallery',
	type: 'object',
	fields: [
		defineField({
			name: 'images',
			title: 'Images',
			type: 'array',
			of: [{ type: 'imageWithAlt' }],
			validation: (rule) => rule.required().min(2),
		}),
	],
	preview: { prepare: () => ({ title: 'Gallery' }) },
});

export const codeBlock = defineType({
	name: 'codeBlock',
	title: 'Code',
	type: 'object',
	fields: [
		defineField({
			name: 'language',
			title: 'Language',
			type: 'string',
			initialValue: 'ts',
		}),
		defineField({ name: 'filename', title: 'Filename', type: 'string' }),
		defineField({
			name: 'code',
			title: 'Code',
			type: 'text',
			rows: 10,
			validation: (rule) => rule.required(),
		}),
	],
	preview: { select: { title: 'filename', subtitle: 'language' } },
});

export const calloutBlock = defineType({
	name: 'calloutBlock',
	title: 'Callout',
	type: 'object',
	fields: [
		defineField({
			name: 'tone',
			title: 'Tone',
			type: 'string',
			initialValue: 'info',
			options: {
				list: [
					{ title: 'Info', value: 'info' },
					{ title: 'Tip', value: 'tip' },
					{ title: 'Warning', value: 'warning' },
				],
				layout: 'radio',
			},
		}),
		defineField({
			name: 'text',
			title: 'Text',
			type: 'text',
			rows: 3,
			validation: (rule) => rule.required(),
		}),
	],
	preview: { select: { title: 'text', subtitle: 'tone' } },
});

export const metricRowBlock = defineType({
	name: 'metricRowBlock',
	title: 'Metric row',
	type: 'object',
	fields: [
		defineField({
			name: 'metrics',
			title: 'Metrics',
			type: 'array',
			of: [{ type: 'metric' }],
			validation: (rule) => rule.required().min(2).max(4),
		}),
	],
	preview: { prepare: () => ({ title: 'Metric row' }) },
});

export const beforeAfterBlock = defineType({
	name: 'beforeAfterBlock',
	title: 'Before / after',
	type: 'object',
	fields: [
		defineField({
			name: 'before',
			title: 'Before',
			type: 'imageWithAlt',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'after',
			title: 'After',
			type: 'imageWithAlt',
			validation: (rule) => rule.required(),
		}),
		defineField({ name: 'caption', title: 'Caption', type: 'localeString' }),
	],
	preview: { prepare: () => ({ title: 'Before / after' }) },
});
