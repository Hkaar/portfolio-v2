import { defineField, defineType, type Rule } from 'sanity';
import { validateThemeContrast } from '../../../src/lib/theme/contrast';
import type { ThemeColors } from '../../../src/lib/theme/defaults';

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

const COLOR_FIELDS: { name: keyof ThemeColors; title: string }[] = [
	{ name: 'background', title: 'Background' },
	{ name: 'surface', title: 'Surface (cards, panels)' },
	{ name: 'text', title: 'Text' },
	{ name: 'mutedText', title: 'Muted text' },
	{ name: 'accent', title: 'Accent' },
	{ name: 'accentContrast', title: 'Text on accent' },
	{ name: 'border', title: 'Border' },
];

/** WCAG AA check for text/background, mutedText/background and accentContrast/accent. */
export const themeColorsValidation = (rule: Rule) =>
	rule.custom((value: Partial<ThemeColors> | undefined) => validateThemeContrast(value ?? {}));

export const themeColors = defineType({
	name: 'themeColors',
	title: 'Theme colors',
	type: 'object',
	fields: COLOR_FIELDS.map(({ name, title }) =>
		defineField({
			name,
			title,
			type: 'string',
			validation: (rule) =>
				rule
					.required()
					.regex(HEX_PATTERN, { name: 'hex color' })
					.error('Use a 6-digit hex color, for example #0a0a0a'),
		}),
	),
});
