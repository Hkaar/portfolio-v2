import { describe, expect, it } from 'vitest';
import { dragonPaths, type Point } from '../src/lib/dragonShape.ts';

const SIZE = 20;
const coordinates = (path: string): Point[] =>
	[...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

describe('dragonPaths', () => {
	const bend: Point[] = [
		[60, 0],
		[40, 0],
		[20, 0],
		[0, 0],
		[0, 20],
		[0, 40],
		[0, 60],
		[0, 80],
	];

	it('draws nothing without cells', () => {
		expect(dragonPaths([], SIZE)).toEqual({ body: '', head: '' });
	});

	it('gives valid coordinates at every length, also while it shrinks away', () => {
		for (let n = 1; n <= bend.length; n++) {
			const { body, head } = dragonPaths(bend.slice(0, n), SIZE);
			expect(head + body).not.toMatch(/NaN|Infinity/);
			expect(head).not.toBe('');
		}
	});

	it('points its nose in the direction it moves', () => {
		const right = coordinates(dragonPaths(bend, SIZE).head);
		expect(Math.max(...right.map(([x]) => x)) - 60).toBeGreaterThan(SIZE / 2);
		const up: Point[] = [
			[0, 0],
			[0, 20],
		];
		expect(Math.min(...coordinates(dragonPaths(up, SIZE).head).map(([, y]) => y))).toBeLessThan(
			-SIZE / 2,
		);
	});

	it('stays within one and a bit cells of its path, so it is not clipped at the grid edge', () => {
		const { body, head } = dragonPaths(bend, SIZE);
		for (const [x, y] of coordinates(body + head)) {
			const nearest = Math.min(...bend.map(([px, py]) => Math.hypot(px - x, py - y)));
			expect(nearest).toBeLessThan(SIZE * 1.4);
		}
	});
});
