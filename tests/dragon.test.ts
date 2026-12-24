import { describe, expect, it } from 'vitest';
import { seededRandom } from '../src/lib/dots.ts';
import {
	dragonCurl,
	dragonPoints,
	dragonSpine,
	placeCurlDot,
	type PlacedDot,
} from '../src/lib/dragon.ts';

describe('dragonPoints', () => {
	it.each([5000, 3000, 2200, 1700, 1600, 1250])('returns %i valid points', (count) => {
		const points = dragonPoints(count, seededRandom(1));
		expect(points).toHaveLength(count);
		const invalid = points.filter((point) =>
			Object.values(point).some((value) => value !== null && !Number.isFinite(value)),
		);
		expect(invalid).toEqual([]);
	});
});

describe('dragonSpine', () => {
	// The spine must change sides exactly at the panel edge, or the dragon jumps there.
	it.each([
		['desktop', { x: 720, y: 340, radius: 470, near: 234, far: 170, unit: 37.6 }],
		['phone', { x: 195, y: 170, radius: 143, near: 270, far: 71, unit: 14.3 }],
	])('keeps the far half above the panel edge and the near half below it on %s', (_name, ring) => {
		for (let t = 0; t <= 30; t += 0.5) {
			for (const { y, z } of dragonSpine(ring, t)) {
				if (z < -1e-9) expect(y).toBeLessThanOrEqual(ring.y + 1e-6);
				if (z > 1e-9) expect(y).toBeGreaterThanOrEqual(ring.y - 1e-6);
			}
		}
	});
});

describe('dragonCurl', () => {
	it('keeps the curled dragon inside its circle, with the head in the middle', () => {
		const points = dragonPoints(1250, seededRandom(1));
		const out: PlacedDot = { x: 0, y: 0, z: 0, depth: 0, light: 0 };
		for (let t = 0; t <= 12; t += 0.5) {
			const curl = dragonCurl(0, 0, 1, t);
			let reach = 0;
			let head = 0;
			for (const point of points) {
				placeCurlDot(point, curl, out);
				const distance = Math.hypot(out.x, out.y);
				reach = Math.max(reach, distance);
				if (point.s === 0) head = Math.max(head, distance);
			}
			// The tail tuft may stick out a little.
			expect(reach).toBeLessThan(1.15);
			expect(reach).toBeGreaterThan(0.8);
			expect(head).toBeLessThan(0.6);
		}
	});
});
