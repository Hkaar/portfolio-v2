/** Geometry of the hero dragon, circling and curled up (no DOM), so it can be unit tested. Angles are in radians, y points down. */

/** Length of the body as an angle on the ring. Less than a full turn, so the head follows the tail. */
export const DRAGON_LENGTH = 4.7;
/** Ring speed in radians per second: one turn takes 20 seconds. */
const SPEED = (Math.PI * 2) / 20;
const SPINE_STEPS = 480;
const HEAD_SCALE = 1.35;
const FINS = 34;

/** `along`, `up` and `side` are offsets from the spine in body radii. `across` is set for body dots only. */
export type DragonPoint = {
	/** Distance behind the head, 0 to DRAGON_LENGTH. */
	s: number;
	along: number;
	up: number;
	side: number;
	/** -1 to 1 across the body, or null for the head, fins, legs, whiskers and tail. */
	across: number | null;
	size: number;
	tone: number;
	/** Added to the depth, so the head covers the neck and the eye covers the head. */
	lift: number;
};

export type DragonRing = {
	/** Centre of the ring: the middle of the top edge of the media panel. */
	x: number;
	y: number;
	radius: number;
	/** How far the ring reaches below and above `y`. */
	near: number;
	far: number;
	/** Body radius in pixels. */
	unit: number;
};

/** One step of the spine. `z` is 1 nearest to the visitor and -1 farthest away. */
export type SpineStep = {
	x: number;
	y: number;
	z: number;
	normalX: number;
	normalY: number;
	tangentX: number;
	tangentZ: number;
	slope: number;
};

type Polygon = readonly (readonly [number, number])[];

// Side view of the head in body radii: x runs from the neck (0) to the nose (3.4), y points up.
const SKULL: Polygon = [
	[-0.5, -0.55],
	[-0.5, 0.7],
	[0.3, 1.15],
	[1.1, 1.1],
	[1.5, 0.75],
	[2.6, 0.6],
	[3.1, 0.75],
	[3.4, 0.45],
	[3.3, 0.05],
	[1.4, -0.1],
	[0.7, -0.5],
];
const JAW: Polygon = [
	[0.3, -0.5],
	[1.2, -0.62],
	[2.5, -1.05],
	[2.75, -0.8],
	[2.8, -1.3],
	[2, -1.5],
	[0.4, -1.1],
];
const HORNS: readonly Polygon[] = [
	[
		[0.6, 1.05],
		[-0.2, 1.55],
		[-1.3, 1.7],
		[-2.4, 2],
		[-1.5, 1.35],
		[-0.3, 0.95],
	],
	[
		[-0.5, 1.5],
		[-0.95, 2.05],
		[-1.35, 2.1],
		[-0.95, 1.5],
	],
];
const MANE: Polygon = [
	[-0.2, 0.8],
	[-1.9, 1.35],
	[-1.2, 0.75],
	[-2.4, 0.55],
	[-1.4, 0.1],
	[-2.3, -0.5],
	[-1.1, -0.45],
	[-1.6, -1.25],
	[0.4, -0.9],
	[0.3, 0.3],
];

function inside(polygon: Polygon, x: number, y: number): boolean {
	let result = false;
	let [px, py] = polygon[polygon.length - 1]!;
	for (const [qx, qy] of polygon) {
		if (qy > y !== py > y && x < ((px - qx) * (y - qy)) / (py - qy) + qx) result = !result;
		[px, py] = [qx, qy];
	}
	return result;
}

/** Brightness of the head at a point, or null outside it. The eye is a hole (0). */
function headTone(x: number, y: number): number | null {
	if (Math.hypot(x - 1.15, y - 0.55) < 0.23) return 0;
	if (inside(SKULL, x, y)) return y > 0.35 ? 1 : 0.8;
	if (inside(JAW, x, y)) return 0.8;
	if (HORNS.some((horn) => inside(horn, x, y))) return 1;
	return inside(MANE, x, y) ? 0.32 : null;
}

/** Body radius along the spine: a slim neck, a full middle and a long taper to the tail. */
function girth(s: number): number {
	const q = s / DRAGON_LENGTH;
	if (q < 0.12) return 0.62 + (0.38 * q) / 0.12;
	return q < 0.45 ? 1 : Math.max(0.1, 1 - 0.9 * ((q - 0.45) / 0.55) ** 1.2);
}

/** Evenly spread numbers from 0 to 1 (R2 sequence). Random numbers would leave gaps in the body. */
const spread = (i: number, step: number) => (i * step) % 1;
const R2_A = 0.7548776662;
const R2_B = 0.569840291;

/** Dots of an Eastern dragon: head, whiskers, back fins, four legs, tail tuft and body. */
export function dragonPoints(count: number, random: () => number): DragonPoint[] {
	const points: DragonPoint[] = [];
	const share = (part: number) => Math.round(count * part);
	const add = (point: Partial<DragonPoint> & { s: number; tone: number }) =>
		points.push({
			along: 0,
			up: 0,
			side: 0,
			across: null,
			size: girth(point.s),
			lift: 0,
			...point,
		});

	const head = share(0.25);
	for (let i = 1; points.length < head; i += 1) {
		const along = -2.6 + 6.1 * spread(i, R2_A);
		const up = -1.6 + 3.8 * spread(i, R2_B);
		const tone = headTone(along, up);
		if (tone === null) continue;
		const side = (random() * 2 - 1) * 0.35;
		add({ s: 0, along, up, side, tone, size: HEAD_SCALE, lift: tone === 0 ? 0.3 : 0.2 });
	}
	for (let i = 0; i < share(0.02); i += 1) {
		const q = random();
		add({
			s: 0,
			along: 3.1 - 0.3 * q - 2.6 * q * q,
			up: 0.1 - q + 0.35 * Math.sin(q * 6),
			side: (i % 2 ? 1 : -1) * (0.5 + 1.1 * q),
			tone: 1,
			size: HEAD_SCALE,
			lift: 0.2,
		});
	}
	for (let i = 0; i < share(0.1); i += 1) {
		const fin = Math.floor(random() * FINS);
		const q = random();
		const s = 0.25 + ((DRAGON_LENGTH - 0.5) * (fin + 0.8 * q)) / FINS;
		add({ s, up: 0.85 + (1 - q) * 0.75 * random(), tone: 1 });
	}
	for (const [s, side] of [
		[0.75, 0.7],
		[0.8, -0.7],
		[2.45, 0.7],
		[2.5, -0.7],
	] as const) {
		for (let i = 0; i < share(0.02); i += 1) {
			const q = random();
			const claw = q > 0.82;
			const knee = q < 0.5 ? -1.3 * q : -0.65 + 2.4 * (q - 0.5);
			const width = (random() * 2 - 1) * (0.32 - 0.1 * q);
			const toe = claw ? (Math.floor(random() * 3) - 1) * 0.35 : 0;
			add({ s, along: knee + width + toe, up: -0.6 - 1.2 * q, side, tone: claw ? 1 : 0.7 });
		}
	}
	for (let i = 0; i < share(0.03); i += 1) {
		const q = random();
		const half = 1.1 * Math.sin(Math.PI * q) * (0.5 + 0.5 * Math.abs(Math.sin(q * 9)));
		const s = DRAGON_LENGTH - 0.05;
		add({ s, along: -2.6 * q, up: (random() * 2 - 1) * half, tone: 0.9, size: 1 });
	}
	for (let i = 1; points.length < count; i += 1) {
		const s = spread(i, R2_A) * DRAGON_LENGTH;
		// Fewer dots where the body is thin, so the density stays the same.
		if (spread(i, 0.3819660113) > girth(s)) continue;
		add({ s, across: spread(i, R2_B) * 2 - 1, tone: 1 });
	}
	return points;
}

/** The spine at time `t` (seconds), from the head to the tail. */
export function dragonSpine(ring: DragonRing, t: number): SpineStep[] {
	const at = (angle: number): [number, number] => {
		const z = Math.sin(angle);
		// The body waves up and down, but not at the sides, where it passes the panel edge.
		const wave = 0.55 * ring.unit * Math.sin(angle * 3 + t * 0.8) * Math.abs(z);
		return [
			ring.x + Math.cos(angle) * ring.radius,
			ring.y + z * (z > 0 ? ring.near : ring.far) + wave,
		];
	};
	return Array.from({ length: SPINE_STEPS + 1 }, (_, i) => {
		const angle = t * SPEED - (i / SPINE_STEPS) * DRAGON_LENGTH;
		const [x, y] = at(angle);
		const [nextX, nextY] = at(angle + 0.01);
		const length = Math.hypot(nextX - x, nextY - y) || 1;
		const z = Math.sin(angle);
		return {
			x,
			y,
			z,
			normalX: -(nextY - y) / length,
			normalY: (nextX - x) / length,
			tangentX: -z,
			tangentZ: Math.cos(angle),
			slope: (z > 0 ? ring.near : ring.far) / ring.radius,
		};
	});
}

export type PlacedDot = { x: number; y: number; z: number; depth: number; light: number };

/** Screen position of one dot. Writes to `out`, because it runs for every dot on every frame. */
export function placeDragonDot(
	point: DragonPoint,
	spine: readonly SpineStep[],
	unit: number,
	out: PlacedDot,
): void {
	const step = spine[Math.round((point.s / DRAGON_LENGTH) * SPINE_STEPS)]!;
	const { z, normalX, normalY, tangentX, tangentZ, slope } = step;
	const size = unit * (1 + 0.28 * z) * point.size;
	out.z = z;
	if (point.across === null) {
		const { along, up, side } = point;
		out.x = step.x + (along * tangentX - side * tangentZ) * size;
		out.y = step.y + ((along * tangentZ + side * tangentX) * slope - up * 0.95) * size;
		// The head is one layer, so it stays clean when it turns. Legs pass in front of and behind the body.
		const turn = point.s === 0 ? 0 : (along * tangentZ + side * tangentX) * 0.08;
		out.depth = z + turn + point.lift;
		out.light = point.tone;
	} else {
		// The body always turns its lit side to the visitor, so no dot is spent on a hidden face.
		const { across } = point;
		const facing = Math.sqrt(1 - across * across);
		out.x = step.x + normalX * across * size;
		out.y = step.y + normalY * across * size;
		out.depth = z + 0.02 * facing;
		const lit = -0.45 * normalX * across - 0.62 * normalY * across + 0.64 * facing;
		out.light = (0.16 + 0.84 * Math.max(0, lit)) * (0.88 + 0.12 * Math.cos(point.s * 46));
	}
	// The far half is fainter.
	out.light *= 0.81 + 0.19 * z;
}

export type CurlStep = {
	x: number;
	y: number;
	/** Towards the head. */
	forwardX: number;
	forwardY: number;
	/** Away from the middle of the curl. */
	outX: number;
	outY: number;
};

/** Everything of the curled dragon that changes per frame. */
export type DragonCurl = { steps: CurlStep[]; unit: number };

/** Turns of the body around the head. */
const CURL_TURNS = 1.65;
/** Room for the head, and the distance between two turns, in body radii. */
const CURL_CORE = 5;
const CURL_PITCH = 2.5;
/** Farthest reach of the curl from its middle in body radii, so the caller can size it by radius. */
const CURL_REACH = 10;
/** The head is larger than on the ring and sits right of the middle, so it fills the room. */
const CURL_HEAD_SCALE = 1.1;
const CURL_HEAD_X = 0.9;

/** The dragon curled around its own head: the neck leaves to the right and the tail ends outside. */
export function dragonCurl(x: number, y: number, radius: number, t: number): DragonCurl {
	const unit = radius / CURL_REACH;
	const at = (q: number): [number, number] => {
		const angle = q * CURL_TURNS * Math.PI * 2;
		// The neck runs outwards first, then the turns widen evenly.
		const open = 1 - (1 - Math.min(1, angle / 2)) ** 2;
		// Slow breathing, and a wave that runs to the tail and grows on the way.
		const breath = 0.12 * Math.sin(t * 1.1);
		const wave = 0.35 * q * Math.sin(angle * 2.5 - t * 1.4);
		const r = (CURL_CORE + breath) * open + CURL_PITCH * (angle / (Math.PI * 2)) + wave;
		return [x + (Math.cos(angle) * r + CURL_HEAD_X) * unit, y + Math.sin(angle) * r * unit];
	};
	const steps = Array.from({ length: SPINE_STEPS + 1 }, (_, i) => {
		const q = i / SPINE_STEPS;
		const [px, py] = at(q);
		const [nextX, nextY] = at(q + 0.002);
		const length = Math.hypot(nextX - px, nextY - py) || 1;
		const forwardX = (px - nextX) / length;
		const forwardY = (py - nextY) / length;
		return { x: px, y: py, forwardX, forwardY, outX: -forwardY, outY: forwardX };
	});
	return { steps, unit };
}

/** Like `placeDragonDot`, for the curl. The head stays upright and lies on top of the body. */
export function placeCurlDot(
	point: DragonPoint,
	{ steps, unit }: DragonCurl,
	out: PlacedDot,
): void {
	const q = point.s / DRAGON_LENGTH;
	const step = steps[Math.round(q * SPINE_STEPS)]!;
	const { forwardX, forwardY, outX, outY } = step;
	const size = unit * point.size;
	out.z = 0;
	if (point.across === null) {
		const { along, up, side, tone, lift } = point;
		if (point.s === 0) {
			out.x = step.x - along * size * CURL_HEAD_SCALE;
			out.y = step.y - (up + side * 0.15) * size * CURL_HEAD_SCALE;
			out.depth = 1 + lift;
		} else {
			out.x = step.x + (forwardX * along + outX * up) * size;
			out.y = step.y + (forwardY * along + outY * up) * size;
			// Fins lie on the next turn; legs lie under the body.
			out.depth = -q + (up > 0 ? 0 : -0.05);
		}
		out.light = tone;
	} else {
		const { across } = point;
		const facing = Math.sqrt(1 - across * across);
		out.x = step.x + outX * across * size;
		out.y = step.y + outY * across * size;
		out.depth = -q + 0.02 * facing;
		const lit = (-0.45 * outX - 0.62 * outY) * across + 0.64 * facing;
		out.light = (0.12 + 0.88 * Math.max(0, lit)) * (0.85 + 0.15 * Math.cos(point.s * 46));
	}
}
