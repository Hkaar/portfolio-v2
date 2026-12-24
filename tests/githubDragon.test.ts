import { describe, expect, it } from 'vitest';
import { dragonLength, dragonSteps } from '../src/lib/githubDragon.ts';

// 53 weeks, the last one partial (3 days), as in a real contribution calendar.
const levels = Array.from({ length: 52 * 7 + 3 }, (_, i) => (i % 5 === 0 || i === 366 ? 4 : 0));

const run = (grid: readonly number[]) => [...dragonSteps(grid)];

describe('dragonSteps', () => {
	const route = run(levels).map((s) => s.cell);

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
		expect(run(levels.map(() => 0))).toEqual([]);
	});

	it.each([
		['a sparse graph', levels],
		['a completely full graph', Array<number>(52 * 7 + 3).fill(1)],
		[
			'a dead-end last week',
			Array.from({ length: 52 * 7 + 1 }, (_, i) => (i % 3 === 0 || i === 364 ? 1 : 0)),
		],
		...[1, 2, 7, 8, 15].map((n): [string, number[]] => [
			`a ${n}-cell grid`,
			Array<number>(n).fill(1),
		]),
	])('never enters its own body and eats everything on %s', (_name, grid) => {
		let body: number[] = [];
		const visited = new Set<number>();
		run(grid).forEach((step, i) => {
			body = body.slice(0, step.length - 1);
			expect(body.includes(step.cell), `step ${i}`).toBe(false);
			body.unshift(step.cell);
			visited.add(step.cell);
		});
		grid.forEach((level, i) => {
			if (level > 0) expect(visited.has(i), `cell ${i}`).toBe(true);
		});
	});
});

describe('dragonLength', () => {
	it('grows from 8 by one per two cells eaten, up to 24', () => {
		expect(dragonLength(0)).toBe(8);
		expect(dragonLength(2)).toBe(9);
		expect(dragonLength(1000)).toBe(24);
	});
});
