import { describe, expect, it } from 'vitest';
import {
	coverArt,
	holidayPoints,
	mobiusPoints,
	morphAmount,
	seededRandom,
	spherePoints,
} from '../src/lib/dots.ts';
import { HOLIDAYS } from '../src/lib/holiday.ts';

describe('dot shapes', () => {
	it.each([
		['Möbius strip', mobiusPoints(500, seededRandom(1)).map((point) => point.p)],
		['sphere', spherePoints(500)],
	])('keeps every point of the %s within radius 1', (_name, points) => {
		for (const point of points) expect(Math.hypot(...point)).toBeLessThanOrEqual(1.0001);
	});

	it.each(HOLIDAYS)('fills the $title shape with lit points within radius 1', ({ value }) => {
		const points = holidayPoints(value, 500, seededRandom(1));
		expect(points).toHaveLength(500);
		for (const { p, light } of points) {
			expect(Math.hypot(...p)).toBeLessThanOrEqual(1.0001);
			expect(light).toBeGreaterThan(0);
			expect(light).toBeLessThanOrEqual(1);
		}
	});
});

describe('morphAmount', () => {
	it('runs from 0 at 90% of the viewport to 1 at 25%', () => {
		expect(morphAmount(900, 1000)).toBe(0);
		expect(morphAmount(250, 1000)).toBe(1);
		expect(morphAmount(575, 1000)).toBeCloseTo(0.5);
	});
});

describe('coverArt', () => {
	it('is stable per seed and differs between seeds', () => {
		expect(coverArt('a')).toEqual(coverArt('a'));
		expect(coverArt('a')).not.toEqual(coverArt('b'));
	});

	it('draws squares that start inside the 320x180 view box', () => {
		const art = coverArt('a');
		expect(art.length).toBeGreaterThan(0);
		for (const { d } of art) {
			for (const [, x, y] of d.matchAll(/M([-\d.]+) ([-\d.]+)/g)) {
				expect(Number(x)).toBeGreaterThanOrEqual(0);
				expect(Number(x)).toBeLessThanOrEqual(320);
				expect(Number(y)).toBeGreaterThanOrEqual(0);
				expect(Number(y)).toBeLessThanOrEqual(180);
			}
		}
	});
});
