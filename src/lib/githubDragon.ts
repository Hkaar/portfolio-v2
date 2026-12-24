/**
 * Route of the dragon that eats the contribution grid. Pure (no DOM), so it can be tested on its own.
 * Cell `i` is week `floor(i / 7)`, weekday `i % 7`, the same layout as the grid. The last week may be partial.
 */

/** Length of the dragon after `eaten` filled cells: 8 at the start, one more per 2 cells, at most 24. */
export function dragonLength(eaten: number): number {
	return Math.min(24, 8 + Math.floor(eaten / 2));
}

/** Steps without eating before the dragon gets one segment shorter. */
const PATIENCE = 120;

export type DragonStep = { cell: number; length: number };

// Same week up and down, then the previous and next week.
function neighbours(cell: number, cells: number): number[] {
	return [cell % 7 > 0 ? cell - 1 : -1, cell % 7 < 6 ? cell + 1 : -1, cell - 7, cell + 7].filter(
		(next) => next >= 0 && next < cells,
	);
}

/**
 * Breadth-first search from the head. `body` is head first and may grow to `max` cells, so segment `k`
 * can be entered at step `d` only when it has moved away: `k + d > max`. Paths end at a `stop` cell.
 */
function search(body: readonly number[], max: number, cells: number, stop?: ReadonlySet<number>) {
	const head = body[0]!;
	const segment = new Map(body.map((cell, k) => [cell, k]));
	const parents = new Map([[head, head]]);
	const depth = new Map([[head, 0]]);
	const order = [head];
	for (const cell of order) {
		if (cell !== head && stop?.has(cell)) continue;
		for (const next of neighbours(cell, cells)) {
			if (parents.has(next)) continue;
			const d = depth.get(cell)! + 1;
			const k = segment.get(next);
			if (k !== undefined && k + d <= max) continue;
			parents.set(next, cell);
			depth.set(next, d);
			order.push(next);
		}
	}
	return { order, parents, depth };
}

/** The body after the head walks `path`. */
function advance(body: readonly number[], path: readonly number[], length: number): number[] {
	return [...path.toReversed(), ...body].slice(0, length);
}

/** A dragon that can still reach its own tail cannot be sealed in. */
function safe(body: readonly number[], max: number, cells: number): boolean {
	return body.length < 3 || search(body, max, cells).parents.has(body.at(-1)!);
}

/**
 * The head's moves, in order, until every cell with a level above 0 is eaten. The dragon never enters its
 * own body or tail. `length` is the dragon's length after that move.
 */
export function* dragonSteps(levels: readonly number[]): Generator<DragonStep, void> {
	const cells = levels.length;
	const food = new Set<number>();
	levels.forEach((level, i) => {
		if (level > 0) food.add(i);
	});
	if (food.size === 0) return;

	let eaten = food.delete(0) ? 1 : 0;
	let shed = 0;
	let idle = 0;
	let body = [0];
	const lengthAt = (count: number) => Math.max(1, dragonLength(count) - shed);
	yield { cell: 0, length: lengthAt(eaten) };

	while (food.size > 0) {
		const max = lengthAt(eaten);
		body = body.slice(0, max);
		const { order, parents } = search(body, max, cells, food);

		// The nearest food that leaves a way back to the tail.
		let path: number[] | undefined;
		for (const target of order) {
			if (target === body[0] || !food.has(target)) continue;
			const candidate: number[] = [];
			for (let at = target; at !== body[0]; at = parents.get(at)!) candidate.push(at);
			candidate.reverse();
			const grown = lengthAt(eaten + 1);
			if (safe(advance(body, candidate, grown), grown, cells)) {
				path = candidate;
				break;
			}
		}

		// Otherwise one safe step, as far from the tail as possible, to open up space.
		if (!path) {
			let best = -1;
			for (const next of neighbours(body[0]!, cells)) {
				const k = body.indexOf(next);
				if (k >= 0 && k < max) continue;
				const grown = lengthAt(eaten + (food.has(next) ? 1 : 0));
				const after = advance(body, [next], grown);
				if (!safe(after, grown, cells)) continue;
				const distance = search(after, grown, cells).depth.get(after.at(-1)!) ?? 0;
				if (distance > best) {
					best = distance;
					path = [next];
				}
			}
		}

		// Trapped: drop one segment and look again. A one-cell dragon always has a move.
		if (!path) {
			shed = dragonLength(eaten) - max + 1;
			continue;
		}

		for (const cell of path) {
			if (food.delete(cell)) {
				eaten++;
				idle = 0;
			} else {
				idle++;
			}
			body = advance(body, [cell], lengthAt(eaten));
			yield { cell, length: lengthAt(eaten) };
		}
		if (idle >= PATIENCE) {
			shed++;
			idle = 0;
		}
	}
}
