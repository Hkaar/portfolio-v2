import { describe, expect, it } from 'vitest';
import { embedSrc, parseShowreel } from '../src/lib/showreel.ts';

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
