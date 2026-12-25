import { describe, expect, it } from 'vitest';
import { embedSrc, fadeGain, parseShowreel } from '../src/lib/showreel.ts';

describe('parseShowreel', () => {
	it('reads YouTube short, watch and embed URLs', () => {
		expect(parseShowreel('https://youtu.be/abc123XYZ')).toEqual({
			provider: 'youtube',
			id: 'abc123XYZ',
		});
		expect(parseShowreel('https://www.youtube.com/watch?v=abc123XYZ&t=5')).toEqual({
			provider: 'youtube',
			id: 'abc123XYZ',
		});
		expect(parseShowreel('https://www.youtube.com/embed/abc123XYZ')).toEqual({
			provider: 'youtube',
			id: 'abc123XYZ',
		});
	});

	it('reads Vimeo page and player URLs', () => {
		expect(parseShowreel('https://vimeo.com/76979871')).toEqual({
			provider: 'vimeo',
			id: '76979871',
		});
		expect(parseShowreel('https://player.vimeo.com/video/76979871')).toEqual({
			provider: 'vimeo',
			id: '76979871',
		});
	});

	it('rejects unknown hosts, malformed ids and empty input', () => {
		expect(parseShowreel('https://example.com/x')).toBeNull();
		expect(parseShowreel('https://vimeo.com/not-a-number')).toBeNull();
		expect(parseShowreel('https://youtu.be/')).toBeNull();
		expect(parseShowreel('not a url')).toBeNull();
		expect(parseShowreel(null)).toBeNull();
	});
});

describe('fadeGain', () => {
	it('is silent at both ends and full in between', () => {
		expect(fadeGain(0, 25)).toBe(0);
		expect(fadeGain(12, 25)).toBe(1);
		expect(fadeGain(25, 25)).toBe(0);
		expect(fadeGain(25.1, 25)).toBe(0);
	});

	it('fades in before the duration is known', () => {
		expect(fadeGain(0, NaN)).toBe(0);
		expect(fadeGain(5, NaN)).toBe(1);
	});

	it('stays silent at both ends of a clip shorter than the fades', () => {
		expect(fadeGain(0, 1)).toBe(0);
		expect(fadeGain(0.5, 1)).toBeLessThan(1);
		expect(fadeGain(1, 1)).toBe(0);
	});
});

describe('embedSrc', () => {
	it('builds nocookie YouTube and Vimeo player URLs with autoplay', () => {
		expect(embedSrc({ provider: 'youtube', id: 'abc123XYZ' })).toBe(
			'https://www.youtube-nocookie.com/embed/abc123XYZ?autoplay=1&rel=0',
		);
		expect(embedSrc({ provider: 'vimeo', id: '76979871' })).toBe(
			'https://player.vimeo.com/video/76979871?autoplay=1',
		);
	});
});
