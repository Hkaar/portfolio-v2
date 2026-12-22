/**
 * Route of the snake that eats the contribution grid. Pure (no DOM), so it can be tested on its own.
 * Cell `i` is week `floor(i / 7)`, weekday `i % 7`, the same layout as the grid. The last week may be partial.
 */

/** Length of the snake after `eaten` filled cells: 4 at the start, one more per 2 cells, at most 20. */
export function snakeLength(eaten: number): number {
	return Math.min(20, 4 + Math.floor(eaten / 2));
}

/** Breadth-first path (start excluded) from `start` to the nearest food cell, or null when there is none. */
function pathToFood(
	start: number,
	food: ReadonlySet<number>,
	blocked: ReadonlySet<number>,
	cells: number,
): number[] | null {
	const parents = new Map([[start, start]]);
	const queue = [start];
	for (const cell of queue) {
		if (cell !== start && food.has(cell)) {
			const path: number[] = [];
			for (let at = cell; at !== start; at = parents.get(at)!) path.push(at);
			return path.reverse();
		}
		// Same week up and down, then the previous and next week.
		const neighbours = [
			cell % 7 > 0 ? cell - 1 : -1,
			cell % 7 < 6 ? cell + 1 : -1,
			cell - 7,
			cell + 7,
		];
		for (const next of neighbours) {
			if (next < 0 || next >= cells || parents.has(next) || blocked.has(next)) continue;
			parents.set(next, cell);
			queue.push(next);
		}
	}
	return null;
}

/** The cells the head visits, in order, until every cell with a level above 0 is eaten. */
export function snakeRoute(levels: readonly number[]): number[] {
	const food = new Set<number>();
	levels.forEach((level, i) => {
		if (level > 0) food.add(i);
	});
	if (food.size === 0) return [];

	const route = [0];
	let eaten = food.delete(0) ? 1 : 0;
	while (food.size > 0) {
		const head = route[route.length - 1]!;
		const body = new Set(route.slice(-(snakeLength(eaten) - 1)));
		// The body may close off every food cell. Then the snake crosses itself.
		const path =
			pathToFood(head, food, body, levels.length) ??
			pathToFood(head, food, new Set(), levels.length)!;
		for (const cell of path) {
			route.push(cell);
			if (food.delete(cell)) eaten++;
		}
	}
	return route;
}
