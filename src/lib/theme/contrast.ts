import type { ThemeColors } from './defaults.ts';

export const MIN_CONTRAST = 4.5;

const HEX = /^#[0-9a-fA-F]{6}$/;

const PAIRS = [
	{ label: 'text/background', foreground: 'text', background: 'background' },
	{ label: 'mutedText/background', foreground: 'mutedText', background: 'background' },
	{ label: 'accentContrast/accent', foreground: 'accentContrast', background: 'accent' },
] as const satisfies readonly {
	label: string;
	foreground: keyof ThemeColors;
	background: keyof ThemeColors;
}[];

function linearChannel(value: number): number {
	const s = value / 255;
	return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2 relative luminance of a `#rrggbb` color. */
export function relativeLuminance(hex: string): number {
	const r = linearChannel(parseInt(hex.slice(1, 3), 16));
	const g = linearChannel(parseInt(hex.slice(3, 5), 16));
	const b = linearChannel(parseInt(hex.slice(5, 7), 16));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio between two `#rrggbb` colors, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
	const la = relativeLuminance(a);
	const lb = relativeLuminance(b);
	return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** `true` when every checked pair meets AA; otherwise the first failing pair's message. */
export function validateThemeContrast(
	colors: Partial<Record<keyof ThemeColors, string>>,
): true | string {
	for (const pair of PAIRS) {
		const foreground = colors[pair.foreground];
		const background = colors[pair.background];
		if (!foreground || !background || !HEX.test(foreground) || !HEX.test(background)) continue;
		const ratio = contrastRatio(foreground, background);
		if (ratio < MIN_CONTRAST) {
			return `${pair.label} contrast is ${ratio.toFixed(2)}:1, needs ${MIN_CONTRAST}:1`;
		}
	}
	return true;
}
