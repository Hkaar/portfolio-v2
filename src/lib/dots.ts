/** Pure geometry for the dot effects (no DOM), so it can be unit tested. */

import type { Holiday } from './holiday.ts';

export type Vec3 = [number, number, number];

/** mulberry32: a small seeded generator, so the same seed always gives the same dots. */
export function seededRandom(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** FNV-1a, 32 bit. */
export function hashSeed(text: string): number {
	let hash = 0x811c9dc5;
	for (let i = 0; i < text.length; i += 1) {
		hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
	}
	return hash >>> 0;
}

export function clamp01(value: number): number {
	return Math.min(1, Math.max(0, value));
}

const STRIP_WIDTH = 0.9;
/** The farthest point of the strip is `1 + width / 2` from the origin; dividing by it gives 1. */
const STRIP_SCALE = 1 + STRIP_WIDTH / 2;
const STEP = 0.001;

function mobiusAt(u: number, v: number): Vec3 {
	const half = (v * STRIP_WIDTH) / 2;
	const r = 1 + half * Math.cos(u / 2);
	return [
		(r * Math.cos(u)) / STRIP_SCALE,
		(r * Math.sin(u)) / STRIP_SCALE,
		(half * Math.sin(u / 2)) / STRIP_SCALE,
	];
}

/** Points and normals on a Möbius strip, scaled so no point is farther than 1 from the origin. */
export function mobiusPoints(count: number, random: () => number): { p: Vec3; n: Vec3 }[] {
	return Array.from({ length: count }, () => {
		const u = random() * Math.PI * 2;
		const v = random() * 2 - 1;
		const p = mobiusAt(u, v);
		const du = mobiusAt(u + STEP, v);
		const dv = mobiusAt(u, v + STEP);
		const [ax, ay, az] = [du[0] - p[0], du[1] - p[1], du[2] - p[2]];
		const [bx, by, bz] = [dv[0] - p[0], dv[1] - p[1], dv[2] - p[2]];
		const nx = ay * bz - az * by;
		const ny = az * bx - ax * bz;
		const nz = ax * by - ay * bx;
		const length = Math.hypot(nx, ny, nz) || 1;
		return { p, n: [nx / length, ny / length, nz / length] };
	});
}

/** Fibonacci sphere of radius 1 (evenly spread; the normal equals the point). */
export function spherePoints(count: number): Vec3[] {
	const golden = Math.PI * (3 - Math.sqrt(5));
	return Array.from({ length: count }, (_, i): Vec3 => {
		const y = 1 - (2 * (i + 0.5)) / count;
		const r = Math.sqrt(1 - y * y);
		return [r * Math.cos(golden * i), y, r * Math.sin(golden * i)];
	});
}

/** Brightness at a point of the unit circle (y points down). 0 is outside the shape. */
type Shape = (x: number, y: number) => number;

/** Five-pointed star, one point up, centred on 0,0. */
function inStar(x: number, y: number, radius: number): boolean {
	const step = (Math.PI * 2) / 5;
	const angle = Math.atan2(x, -y);
	const d = Math.abs(angle - Math.round(angle / step) * step);
	const inner = radius * 0.382;
	const edge =
		(radius * inner * Math.sin(step / 2)) / (radius * Math.sin(d) + inner * Math.sin(step / 2 - d));
	return Math.hypot(x, y) <= edge;
}

/** Christmas tree tiers: top, bottom, half width at the bottom. */
const TIERS = [
	[-0.66, -0.2, 0.3],
	[-0.38, 0.2, 0.45],
	[-0.05, 0.62, 0.6],
] as const;
const BAUBLES = [
	[-0.12, -0.3],
	[0.16, 0.02],
	[-0.2, 0.12],
	[0.05, 0.36],
	[-0.32, 0.5],
	[0.34, 0.5],
] as const;

const SHAPES: Record<Holiday, Shape> = {
	// Firework: a core, twelve rays and a spark at the end of each ray.
	'new-year': (x, y) => {
		const r = Math.hypot(x, y);
		const a = Math.atan2(y, x);
		const step = Math.PI / 6;
		const d = a - Math.round(a / step) * step;
		if (r < 0.1) return 1;
		if (r > 0.2 && r < 0.82 && r * Math.abs(Math.sin(d)) < 0.035) return 0.35 + 0.5 * r;
		return Math.hypot(r * Math.cos(d) - 0.9, r * Math.sin(d)) < 0.08 ? 1 : 0;
	},
	// Waving flag: a strong stripe over a faint one.
	'independence-day': (x, y) => {
		const v = y - 0.06 * Math.sin(x * 4);
		if (Math.abs(x) > 0.8 || Math.abs(v) > 0.533) return 0;
		return v < 0 ? 1 : 0.35;
	},
	eid: (x, y) => {
		if (inStar(x - 0.3, y, 0.28)) return 1;
		return Math.hypot(x + 0.1, y) < 0.8 && Math.hypot(x - 0.2, y) > 0.66 ? 0.75 : 0;
	},
	christmas: (x, y) => {
		if (inStar(x, y + 0.78, 0.18)) return 1;
		const inTree = TIERS.some(
			([top, bottom, half]) =>
				y >= top && y < bottom && Math.abs(x) < (half * (y - top)) / (bottom - top),
		);
		if (inTree) return BAUBLES.some(([bx, by]) => Math.hypot(x - bx, y - by) < 0.06) ? 1 : 0.5;
		return Math.abs(x) < 0.09 && y >= 0.62 && y < 0.82 ? 0.2 : 0;
	},
	halloween: (x, y) => {
		if (Math.abs(x - 0.05) < 0.08 && y > -0.8 && y < -0.54) return 0.35;
		const v = (y - 0.1) / 0.68;
		const h = 1 - v * v;
		if (h <= 0 || Math.abs(x) > 0.85 * Math.sqrt(h)) return 0;
		const eye = y > -0.3 && y < 0.06 && Math.abs(Math.abs(x) - 0.32) < (0.2 * (y + 0.3)) / 0.36;
		const tooth = Math.abs(x - 0.12) < 0.07 && y < 0.32;
		const mouth = y > 0.22 && (x / 0.5) ** 2 + ((y - 0.22) / 0.3) ** 2 < 1 && !tooth;
		if (eye || mouth) return 0;
		// Vertical ribs.
		const u = x / (0.85 * Math.sqrt(h));
		return 0.65 + 0.3 * Math.abs(Math.cos(u * Math.PI * 1.5));
	},
};

/** Random points inside a holiday shape, with their brightness. Same radius limit as the other shapes. */
export function holidayPoints(
	holiday: Holiday,
	count: number,
	random: () => number,
): { p: Vec3; light: number }[] {
	const shape = SHAPES[holiday];
	return Array.from({ length: count }, () => {
		for (;;) {
			const x = random() * 2 - 1;
			const y = random() * 2 - 1;
			const light = Math.hypot(x, y) > 0.99 ? 0 : shape(x, y);
			if (light > 0) return { p: [x, y, (random() * 2 - 1) * 0.08], light };
		}
	});
}

/** 0 when the next section's top is at 90% of the viewport, 1 when it is at 25%. */
export function morphAmount(top: number, viewport: number): number {
	return clamp01((viewport * 0.9 - top) / (viewport * 0.65));
}

const COVER_WIDTH = 320;
const COVER_HEIGHT = 180;
const COVER_STEP = 10;
const COVER_OPACITY = [0.4, 0.7, 1] as const;

const round = (value: number) => Math.round(value * 10) / 10;

/** Dot art for a post without a cover: SVG path data per opacity level, viewBox 320x180. */
export function coverArt(seed: string): { d: string; opacity: number }[] {
	const random = seededRandom(hashSeed(seed));
	const variant = Math.floor(random() * 3);
	const cx = 96 + random() * 128;
	const cy = 54 + random() * 72;
	const phase = random() * Math.PI * 2;

	const value = (x: number, y: number) => {
		if (variant === 0) {
			const dist = Math.hypot(x - cx, y - cy);
			return (0.5 + 0.5 * Math.cos(dist / 14 + phase)) * Math.max(0, 1 - dist / 220);
		}
		if (variant === 1) {
			const s = x + y * 0.4 + phase * 17;
			return ((s % 107) / 107) * (0.35 + (0.65 * x) / COVER_WIDTH);
		}
		return Math.max(0, 1 - Math.abs(y - (cy + 35 * Math.sin(x / 45 + phase))) / 45);
	};

	const paths = ['', '', ''];
	for (let x = COVER_STEP / 2; x < COVER_WIDTH; x += COVER_STEP) {
		for (let y = COVER_STEP / 2; y < COVER_HEIGHT; y += COVER_STEP) {
			const v = value(x, y);
			if (v < 0.15) continue;
			const side = 8 * v;
			const a = round(side);
			const level = v < 0.4 ? 0 : v < 0.7 ? 1 : 2;
			paths[level] += `M${round(x - side / 2)} ${round(y - side / 2)}h${a}v${a}h-${a}z`;
		}
	}
	return paths
		.map((d, level) => ({ d, opacity: COVER_OPACITY[level]! }))
		.filter((entry) => entry.d);
}
