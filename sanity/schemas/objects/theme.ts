import { defineField, defineType } from 'sanity';
import { DARK_COLORS, DEFAULT_THEME, LIGHT_COLORS } from '../../../src/lib/theme/defaults';
import { themeColorsValidation } from './themeColors';

export const theme = defineType({
	name: 'theme',
	title: 'Theme',
	type: 'object',
	fields: [
		defineField({
			name: 'defaultMode',
			title: 'Default mode',
			type: 'string',
			initialValue: DEFAULT_THEME.defaultMode,
			options: {
				list: [
					{ title: 'Dark', value: 'dark' },
					{ title: 'Light', value: 'light' },
					{ title: 'System', value: 'system' },
				],
				layout: 'radio',
			},
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'dark',
			title: 'Dark colors',
			type: 'themeColors',
			initialValue: DARK_COLORS,
			validation: themeColorsValidation,
		}),
		defineField({
			name: 'light',
			title: 'Light colors',
			type: 'themeColors',
			initialValue: LIGHT_COLORS,
			validation: themeColorsValidation,
		}),
		defineField({
			name: 'displayFont',
			title: 'Display font',
			type: 'string',
			initialValue: DEFAULT_THEME.displayFont,
			options: {
				list: [
					{ title: 'Inter Tight', value: 'inter-tight' },
					{ title: 'Space Grotesk', value: 'space-grotesk' },
					{ title: 'Manrope', value: 'manrope' },
				],
			},
		}),
		defineField({
			name: 'bodyFont',
			title: 'Body font',
			type: 'string',
			initialValue: DEFAULT_THEME.bodyFont,
			options: {
				list: [
					{ title: 'Inter', value: 'inter' },
					{ title: 'DM Sans', value: 'dm-sans' },
					{ title: 'IBM Plex Sans', value: 'ibm-plex-sans' },
				],
			},
		}),
		defineField({
			name: 'radius',
			title: 'Corner radius',
			type: 'string',
			initialValue: DEFAULT_THEME.radius,
			options: {
				list: [
					{ title: 'Small', value: 'sm' },
					{ title: 'Medium', value: 'md' },
					{ title: 'Large', value: 'lg' },
				],
				layout: 'radio',
			},
		}),
		defineField({
			name: 'motionIntensity',
			title: 'Motion intensity',
			type: 'string',
			initialValue: DEFAULT_THEME.motionIntensity,
			options: {
				list: [
					{ title: 'Full', value: 'full' },
					{ title: 'Reduced', value: 'reduced' },
				],
				layout: 'radio',
			},
		}),
	],
});
