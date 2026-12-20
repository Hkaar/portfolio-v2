import { defineField, defineType } from 'sanity';

export const heroMedia = defineType({
	name: 'heroMedia',
	title: 'Hero media',
	type: 'object',
	fields: [
		defineField({
			name: 'type',
			title: 'Media type',
			type: 'string',
			initialValue: 'placeholder',
			options: {
				list: [
					{ title: 'Placeholder (built in)', value: 'placeholder' },
					{ title: 'Image', value: 'image' },
					{ title: 'Video loop', value: 'video' },
				],
				layout: 'radio',
			},
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'image',
			title: 'Image',
			type: 'imageWithAlt',
			description: 'Used when the media type is Image.',
			validation: (rule) =>
				rule.custom((value, context) =>
					(context.parent as { type?: string } | undefined)?.type === 'image' && !value
						? 'Required when media type is image'
						: true,
				),
		}),
		defineField({
			name: 'imageLight',
			title: 'Image (light theme)',
			type: 'image',
			description: 'Optional second image for the light theme. Uses the alt text of Image.',
		}),
		defineField({
			name: 'video',
			title: 'Video loop',
			type: 'object',
			description: 'Used when the media type is Video loop. Keep each file at 4 MB or less.',
			fields: [
				defineField({
					name: 'mp4',
					title: 'MP4 (H.264)',
					type: 'file',
					options: { accept: 'video/mp4' },
				}),
				defineField({
					name: 'webm',
					title: 'WebM',
					type: 'file',
					options: { accept: 'video/webm' },
				}),
				defineField({
					name: 'poster',
					title: 'Poster image',
					type: 'imageWithAlt',
				}),
			],
			validation: (rule) =>
				rule.custom((value, context) =>
					(context.parent as { type?: string } | undefined)?.type === 'video' &&
					(!value?.mp4 || !value?.webm || !value?.poster)
						? 'Required when media type is video (MP4, WebM and poster)'
						: true,
				),
		}),
		defineField({
			name: 'overlay',
			title: 'Text overlay',
			type: 'string',
			initialValue: 'light',
			options: {
				list: [
					{ title: 'None', value: 'none' },
					{ title: 'Light', value: 'light' },
					{ title: 'Strong', value: 'strong' },
				],
				layout: 'radio',
			},
		}),
	],
});
