import { DashboardIcon } from '@sanity/icons/Dashboard';
import { defineField, defineType } from 'sanity';

export const status = defineType({
	name: 'status',
	title: 'Status',
	type: 'document',
	icon: DashboardIcon,
	fields: [
		defineField({
			name: 'availability',
			title: 'Availability',
			type: 'string',
			initialValue: 'open-to-work',
			options: {
				list: [
					{ title: 'Open to work', value: 'open-to-work' },
					{ title: 'Freelance', value: 'freelance' },
					{ title: 'Busy', value: 'busy' },
					{ title: 'Not available', value: 'not-available' },
				],
				layout: 'radio',
			},
			validation: (rule) => rule.required(),
		}),
		defineField({ name: 'headline', title: 'Headline', type: 'localeString' }),
		defineField({ name: 'currentlyBuilding', title: 'Currently building', type: 'localeString' }),
		defineField({ name: 'currentlyLearning', title: 'Currently learning', type: 'localeString' }),
		defineField({ name: 'basedIn', title: 'Based in', type: 'string' }),
		defineField({
			name: 'updatedAt',
			title: 'Updated at',
			type: 'datetime',
			initialValue: () => new Date().toISOString(),
		}),
	],
	preview: {
		prepare: () => ({ title: 'Status' }),
	},
});
