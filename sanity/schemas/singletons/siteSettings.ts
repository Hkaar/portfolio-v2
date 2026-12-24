import { CogIcon } from '@sanity/icons/Cog';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { HOLIDAYS } from '../../../src/lib/holiday';

export const siteSettings = defineType({
	name: 'siteSettings',
	title: 'Site settings',
	type: 'document',
	icon: CogIcon,
	fields: [
		defineField({
			name: 'name',
			title: 'Name',
			type: 'string',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'alias',
			title: 'Dev alias',
			type: 'string',
			description: 'Optional handle you are also known by. Shown on About and in the footer.',
		}),
		defineField({ name: 'title', title: 'Title', type: 'localeString' }),
		defineField({ name: 'tagline', title: 'Tagline', type: 'localeString' }),
		defineField({ name: 'shortBio', title: 'Short bio', type: 'localeText' }),
		defineField({ name: 'longBio', title: 'Long bio', type: 'localeBlock' }),
		defineField({ name: 'avatar', title: 'Avatar', type: 'imageWithAlt' }),
		defineField({ name: 'location', title: 'Location', type: 'string' }),
		defineField({
			name: 'timezone',
			title: 'Timezone',
			type: 'string',
			description: 'IANA name, for example Asia/Jakarta',
		}),
		defineField({ name: 'email', title: 'Email', type: 'email' }),
		defineField({
			name: 'socials',
			title: 'Social links',
			type: 'array',
			of: [
				defineArrayMember({
					type: 'object',
					name: 'social',
					fields: [
						defineField({
							name: 'platform',
							title: 'Platform',
							type: 'string',
							options: {
								list: [
									{ title: 'GitHub', value: 'github' },
									{ title: 'LinkedIn', value: 'linkedin' },
									{ title: 'X', value: 'x' },
									{ title: 'Instagram', value: 'instagram' },
									{ title: 'Dribbble', value: 'dribbble' },
									{ title: 'YouTube', value: 'youtube' },
									{ title: 'Other', value: 'other' },
								],
							},
							validation: (rule) => rule.required(),
						}),
						defineField({
							name: 'url',
							title: 'URL',
							type: 'url',
							validation: (rule) => rule.required().uri({ scheme: ['https'] }),
						}),
					],
					preview: {
						select: { platform: 'platform', url: 'url' },
						prepare: ({ platform, url }) => ({ title: platform, subtitle: url }),
					},
				}),
			],
		}),
		defineField({ name: 'defaultSeo', title: 'Default SEO', type: 'seo' }),
		defineField({ name: 'theme', title: 'Theme', type: 'theme' }),
		defineField({
			name: 'holidayEffects',
			title: 'Holiday effects',
			type: 'array',
			description:
				'Changes the hero and footer dots during these dates. If periods overlap, the first one in the list wins. Add new dates each year for holidays that move, such as Eid.',
			of: [
				defineArrayMember({
					type: 'object',
					name: 'holidayPeriod',
					fields: [
						defineField({
							name: 'holiday',
							title: 'Holiday',
							type: 'string',
							options: { list: [...HOLIDAYS] },
							validation: (rule) => rule.required(),
						}),
						defineField({
							name: 'startDate',
							title: 'Start date',
							type: 'date',
							validation: (rule) => rule.required(),
						}),
						defineField({
							name: 'endDate',
							title: 'End date',
							type: 'date',
							validation: (rule) =>
								rule.required().custom((value, context) => {
									const start = (context.parent as { startDate?: string } | undefined)?.startDate;
									if (!value || !start) return true;
									return value >= start || 'End date must be on or after the start date';
								}),
						}),
					],
					preview: {
						select: { holiday: 'holiday', start: 'startDate', end: 'endDate' },
						prepare: ({ holiday, start, end }) => ({
							title: HOLIDAYS.find(({ value }) => value === holiday)?.title ?? 'Holiday',
							subtitle: [start, end].filter(Boolean).join(' – '),
						}),
					},
				}),
			],
		}),
	],
	preview: {
		prepare: () => ({ title: 'Site settings' }),
	},
});
