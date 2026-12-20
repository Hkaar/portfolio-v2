import { describe, expect, it } from 'vitest';
import { DARK_COLORS, LIGHT_COLORS } from '../src/lib/theme/defaults.ts';
import { fontStack, themeToCss } from '../src/lib/theme/theme.ts';

describe('themeToCss', () => {
	it('scopes dark colors to data-theme="dark"', () => {
		const css = themeToCss({ dark: { background: '#0a0a0a' } });
		const block = css.slice(css.indexOf(':root[data-theme="dark"]{'));
		expect(block).toContain('--bg:#0a0a0a');
	});

	it('falls back to the default light background for an invalid hex', () => {
		const css = themeToCss({ light: { background: 'red' } });
		expect(css).toContain(`--bg:${LIGHT_COLORS.background}`);
		expect(css).not.toContain('red');
	});

	it('emits the default palettes when the input is missing', () => {
		const css = themeToCss(null);
		expect(css).toContain(`--bg:${LIGHT_COLORS.background}`);
		expect(css).toContain(`:root[data-theme="dark"]{`);
		expect(css).toContain(`--bg:${DARK_COLORS.background}`);
	});
});

describe('fontStack', () => {
	it('uses the fallback for an unknown font key', () => {
		expect(fontStack('comic-sans', 'inter-tight')).toContain("'Inter Tight'");
	});
});
