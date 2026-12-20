import { describe, expect, it } from 'vitest';
import { contrastRatio, validateThemeContrast } from '../src/lib/theme/contrast.ts';
import { DARK_COLORS, LIGHT_COLORS } from '../src/lib/theme/defaults.ts';

describe('contrastRatio', () => {
	it('gives 21:1 for black on white', () => {
		expect(Math.abs(contrastRatio('#000000', '#ffffff') - 21)).toBeLessThan(0.01);
	});
	it('fails AA for #777777 on white', () => {
		expect(contrastRatio('#777777', '#ffffff')).toBeLessThan(4.5);
	});
});

describe('validateThemeContrast', () => {
	it('names the failing pair', () => {
		const result = validateThemeContrast({ ...LIGHT_COLORS, mutedText: '#777777' });
		expect(result).toMatch(/^mutedText\/background contrast is \d\.\d{2}:1, needs 4\.5:1$/);
	});
	it('passes the default dark and light sets', () => {
		expect(validateThemeContrast(DARK_COLORS)).toBe(true);
		expect(validateThemeContrast(LIGHT_COLORS)).toBe(true);
	});
});
