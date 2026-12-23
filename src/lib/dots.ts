/** Pure geometry for the dot effects (no DOM), so it can be unit tested. */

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
