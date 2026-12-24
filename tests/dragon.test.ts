import { describe, expect, it } from 'vitest';
import { seededRandom } from '../src/lib/dots.ts';
import {
	dragonPoints,
	dragonSpine,
	placeDragonDot,
	ringExit,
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
			for (const { y, depth: z } of dragonSpine(ring, t)) {
				if (z < -1e-9) expect(y).toBeLessThanOrEqual(ring.y + 1e-6);
				if (z > 1e-9) expect(y).toBeGreaterThanOrEqual(ring.y - 1e-6);
			}
		}
	});
});

describe('dragon flight', () => {
	const ring = { x: 720, y: 340, radius: 470, near: 234, far: 170, unit: 37.6 };

	it('keeps the curled dragon inside its circle, with the head in the middle', () => {
		const points = dragonPoints(1250, seededRandom(1));
		const out: PlacedDot = { x: 0, y: 0, front: false, onRing: true, depth: 0, light: 0 };
		for (let t = 0; t <= 12; t += 0.5) {
			const spine = dragonSpine(ring, t, { x: 0, y: 0, radius: 1 }, 1);
			let reach = 0;
			let head = 0;
			for (const point of points) {
				placeDragonDot(point, spine, out);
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

	const curl = { x: 1070, y: 1050, radius: 225 };

	it('keeps the body in one piece for the whole flight', () => {
		for (let t = 0; t < 20; t += 0.5) {
			for (let flight = 0; flight <= 1; flight += 0.05) {
				const spine = dragonSpine(ring, t, curl, flight);
				let gap = 0;
				for (let i = 1; i < spine.length; i += 1) {
					gap = Math.max(
						gap,
						Math.hypot(spine[i]!.x - spine[i - 1]!.x, spine[i]!.y - spine[i - 1]!.y),
					);
				}
				// 480 steps of a body about 1700px long.
				expect(gap).toBeLessThan(9);
			}
		}
	});

	it('moves without jumps while time passes in mid flight', () => {
		for (let begin = 0; begin < 20; begin += 1) {
			const exit = ringExit(begin);
			for (const flight of [0.2, 0.4, 0.6, 0.8]) {
				let before = dragonSpine(ring, begin, curl, flight, exit);
				for (let t = begin + 1 / 60; t < begin + 0.5; t += 1 / 60) {
					const now = dragonSpine(ring, t, curl, flight, exit);
					const jump = Math.max(
						...now.map((step, i) => Math.hypot(step.x - before[i]!.x, step.y - before[i]!.y)),
					);
					expect(jump).toBeLessThan(12);
					before = now;
				}
			}
		}
	});
});
