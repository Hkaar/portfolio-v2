import { describe, expect, it } from 'vitest';
import { snakeLength, snakeRoute } from '../src/lib/githubSnake.ts';

// 53 weeks, the last one partial (3 days), as in a real contribution calendar.
const levels = Array.from({ length: 52 * 7 + 3 }, (_, i) => (i % 5 === 0 || i === 366 ? 4 : 0));

describe('snakeRoute', () => {
	const route = snakeRoute(levels);

	it('visits every filled cell', () => {
		const visited = new Set(route);
		levels.forEach((level, i) => {
			if (level > 0) expect(visited.has(i), `cell ${i}`).toBe(true);
		});
	});

	it('moves one cell up, down, left or right, and stays inside the grid', () => {
		route.forEach((cell, step) => {
			expect(cell).toBeGreaterThanOrEqual(0);
			expect(cell).toBeLessThan(levels.length);
			if (step === 0) return;
			const previous = route[step - 1]!;
			const weeks = Math.abs(Math.floor(cell / 7) - Math.floor(previous / 7));
			const days = Math.abs((cell % 7) - (previous % 7));
			expect(weeks + days, `step ${step}`).toBe(1);
		});
	});

	it('has no route on an empty graph', () => {
		expect(snakeRoute(levels.map(() => 0))).toEqual([]);
	});
});

describe('snakeLength', () => {
	it('grows from 4 by one per two cells eaten, up to 20', () => {
		expect(snakeLength(0)).toBe(4);
		expect(snakeLength(2)).toBe(5);
		expect(snakeLength(1000)).toBe(20);
	});
});
