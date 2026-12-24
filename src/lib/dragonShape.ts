/**
 * Outline of the dragon that walks over the contribution grid, seen from above. Pure (no DOM).
 * Seen from above it is symmetric, so it never has to flip when it turns around.
 */

export type Point = readonly [x: number, y: number];

/** SVG path data. The head is separate, so its outline can separate it from the body below it. */
export type DragonPaths = { body: string; head: string };

/** The head is larger than life, so it stays readable on a 12px cell. */
const HEAD_SCALE = 1.2;
/** Curve samples per cell. */
const SAMPLES = 4;

// Shapes in cell units: x points to the nose, y to the side. Only one half is listed.
const HEAD_HALF: Point[] = [
	[0.92, 0],
	[0.92, 0.12],
	[0.8, 0.22],
	[0.62, 0.18],
	[0.42, 0.2],
	[0.26, 0.38],
	[0.06, 0.42],
	// Horn, swept back.
	[-0.24, 0.46],
	[-0.95, 0.66],
	[-0.4, 0.3],
	// Mane.
	[-0.78, 0.2],
	[-0.42, 0],
];
const WHISKER: Point[] = [
	[0.82, 0.16],
	[0.7, 0.42],
	[0.36, 0.62],
	[-0.1, 0.8],
	[0.32, 0.54],
	[0.6, 0.36],
	[0.68, 0.16],
];
const EYE: Point[] = [
	[0.36, 0.09],
	[0.2, 0.3],
	[0.04, 0.27],
	[0.1, 0.1],
];
const LEG: Point[] = [
	[0.2, 0.1],
	[0.12, 0.5],
	[0.38, 0.66],
	[0.14, 0.65],
	[0.12, 0.8],
	[-0.02, 0.66],
	[-0.2, 0.7],
	[-0.12, 0.5],
	[-0.2, 0.1],
];
const TAIL_HALF: Point[] = [
	[0.3, 0.05],
	[0.05, 0.26],
	[-0.5, 0.36],
	[-0.26, 0.14],
	[-0.8, 0],
];

const mirror = (shape: readonly Point[]): Point[] =>
	shape.map(([x, y]): Point => [x, -y]).reverse();
const HEAD = [...HEAD_HALF, ...mirror(HEAD_HALF)];
const TAIL = [...TAIL_HALF, ...mirror(TAIL_HALF)];

const polygon = (points: readonly Point[]) =>
	`M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;

/** Half the body width, in cells, at `u` from the neck (0) to the tail (1). */
const halfWidth = (u: number) =>
	0.26 + 0.1 * Math.sin(Math.PI * Math.min(1, u * 1.6)) - 0.2 * u * u;

/** Rounds the corners: each cell centre becomes the control point of a curve between the cell edges. */
function smooth(points: readonly Point[]): Point[] {
	const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
	const out: Point[] = [points[0]!];
	for (let i = 1; i < points.length - 1; i++) {
		const control = points[i]!;
		const from = middle(points[i - 1]!, control);
		const to = middle(control, points[i + 1]!);
		for (let s = 0; s < SAMPLES; s++) {
			const t = s / SAMPLES;
			const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
			out.push([
				a * from[0] + b * control[0] + c * to[0],
				a * from[1] + b * control[1] + c * to[1],
			]);
		}
	}
	if (points.length > 1) out.push(points.at(-1)!);
	return out;
}

/** `points` are the cell centres under the dragon, head first. `size` is the width of one cell. */
export function dragonPaths(points: readonly Point[], size: number): DragonPaths {
	if (points.length === 0) return { body: '', head: '' };

	const spine = smooth(points);
	const last = spine.length - 1;
	// Unit vector towards the head. A one-cell dragon has no direction yet, so it looks down the first week.
	const facing = (i: number): Point => {
		const a = spine[Math.max(0, i - 1)]!;
		const b = spine[Math.min(last, i + 1)]!;
		const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
		return length ? [(a[0] - b[0]) / length, (a[1] - b[1]) / length] : [0, 1];
	};
	const place = (shape: readonly Point[], i: number, scale = size): string => {
		const [ox, oy] = spine[i]!;
		const [fx, fy] = facing(i);
		return polygon(
			shape.map(([x, y]) => [ox + (x * fx - y * fy) * scale, oy + (x * fy + y * fx) * scale]),
		);
	};

	// The eyes turn the other way round than the head, so the nonzero fill rule cuts them out.
	const eyes = [[...EYE].reverse(), mirror(EYE).reverse()];
	const head = [HEAD, WHISKER, mirror(WHISKER), ...eyes]
		.map((shape) => place(shape, 0, size * HEAD_SCALE))
		.join('');
	if (last === 0) return { body: '', head };

	const left: Point[] = [];
	const right: Point[] = [];
	spine.forEach(([x, y], i) => {
		const [fx, fy] = facing(i);
		// Every second sample stands out a little: the edge reads as scales.
		const w = (halfWidth(i / last) + (i % 2 ? 0.07 : 0)) * size;
		left.push([x - fy * w, y + fx * w]);
		right.push([x + fy * w, y - fx * w]);
	});
	const parts = [polygon([...left, ...right.reverse()]), place(TAIL, last)];
	// Legs need room between the horns and the tail.
	if (points.length >= 6) {
		for (const u of [0.3, 0.68]) {
			const i = Math.round(last * u);
			parts.push(place(LEG, i), place(mirror(LEG), i));
		}
	}
	return { body: parts.join(''), head };
}
