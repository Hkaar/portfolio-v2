import { describe, expect, it } from 'vitest';
import { seededRandom } from '../src/lib/dots.ts';
import { dragonPoints, dragonSpine } from '../src/lib/dragon.ts';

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
