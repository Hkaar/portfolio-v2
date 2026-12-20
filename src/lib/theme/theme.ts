import { DARK_COLORS, DEFAULT_THEME, LIGHT_COLORS, type ThemeColors } from './defaults.ts';

/** The CMS `theme` object; every field may be missing, so invalid input falls back to defaults. */
export type ThemeInput = {
	dark?: Partial<ThemeColors> | null;
	light?: Partial<ThemeColors> | null;
	displayFont?: string | null;
	bodyFont?: string | null;
	radius?: string | null;
};

const FONT_STACKS = {
	'inter-tight': "'Inter Tight', system-ui, sans-serif",
	'space-grotesk': "'Space Grotesk', system-ui, sans-serif",
	manrope: "'Manrope', system-ui, sans-serif",
	inter: "'Inter', system-ui, sans-serif",
	'dm-sans': "'DM Sans', system-ui, sans-serif",
	'ibm-plex-sans': "'IBM Plex Sans', system-ui, sans-serif",
} as const;

const RADIUS = { sm: '8px', md: '16px', lg: '28px' } as const;

const COLOR_VARS: Record<keyof ThemeColors, string> = {
	background: '--bg',
	surface: '--surface',
	text: '--fg',
	mutedText: '--muted',
	accent: '--accent',
	accentContrast: '--accent-contrast',
	border: '--border',
};

const HEX = /^#[0-9a-fA-F]{6}$/;

/** CSS font-family list for a CMS font key; unknown keys use `fallback`. */
export function fontStack(key: unknown, fallback: keyof typeof FONT_STACKS): string {
	return typeof key === 'string' && Object.hasOwn(FONT_STACKS, key)
		? FONT_STACKS[key as keyof typeof FONT_STACKS]
		: FONT_STACKS[fallback];
}

export function resolveColors(
	input: Partial<ThemeColors> | null | undefined,
	fallback: ThemeColors,
): ThemeColors {
	const out = { ...fallback };
	if (!input) return out;
	for (const key of Object.keys(fallback) as (keyof ThemeColors)[]) {
		const value = input[key];
		if (typeof value === 'string' && HEX.test(value)) out[key] = value;
	}
	return out;
}

function colorVars(colors: ThemeColors): string {
	return (Object.keys(COLOR_VARS) as (keyof ThemeColors)[])
		.map((key) => `${COLOR_VARS[key]}:${colors[key]}`)
		.join(';');
}

/**
 * Builds the theme stylesheet from CMS values. Light colors are the base, dark colors apply
 * under `data-theme="dark"`, and with no attribute the OS preference decides (no-JS fallback).
 * The boot script always sets `data-theme`, so the media query only matters before JS runs.
 */
export function themeToCss(input?: ThemeInput | null): string {
	const light = resolveColors(input?.light, LIGHT_COLORS);
	const dark = resolveColors(input?.dark, DARK_COLORS);
	const radius = RADIUS[input?.radius as keyof typeof RADIUS] ?? RADIUS[DEFAULT_THEME.radius];
	const fonts = [
		`--font-display:${fontStack(input?.displayFont, DEFAULT_THEME.displayFont)}`,
		`--font-body:${fontStack(input?.bodyFont, DEFAULT_THEME.bodyFont)}`,
		`--radius:${radius}`,
	].join(';');
	return [
		`:root{${fonts};${colorVars(light)}}`,
		`@media (prefers-color-scheme:dark){:root:not([data-theme]){${colorVars(dark)}}}`,
		`:root[data-theme="light"]{${colorVars(light)}}`,
		`:root[data-theme="dark"]{${colorVars(dark)}}`,
	].join('\n');
}
