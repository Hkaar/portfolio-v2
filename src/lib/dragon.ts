/** Geometry of the hero dragon: circling, in flight and curled up (no DOM), so it can be unit tested. Angles are in radians, y points down. */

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

/** Where the dragon curls up. */
export type DragonCurl = { x: number; y: number; radius: number };

/** One step of the spine, with the directions of the body parts on the screen. */
export type SpineStep = {
	x: number;
	y: number;
	/** The dragon passes in front of the media panel here. */
	front: boolean;
	onRing: boolean;
	/** Body radius in pixels. */
	unit: number;
	depth: number;
	/** 1 is full brightness. The far half of the ring is fainter. */
	shade: number;
	/** Across the body. */
	normalX: number;
	normalY: number;
	alongX: number;
	alongY: number;
	upX: number;
	upY: number;
	sideX: number;
	sideY: number;
	/** How much a dot in front of or behind the body changes its depth. */
	turnAlong: number;
	turnSide: number;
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

/** Turns of the body around the head. */
const CURL_TURNS = 1.65;
/** Room for the head, and the distance between two turns, in body radii. */
const CURL_CORE = 5;
const CURL_PITCH = 2.5;
/** Farthest reach of the curl from its middle in body radii, so the caller can size it by radius. */
const CURL_REACH = 10;
/** The head sits right of the middle, so it fills the room. */
const CURL_HEAD_X = 0.9;

type Point = [x: number, y: number];

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const smooth = (value: number) => value * value * (3 - 2 * value);

/** The curled body at `q`, from the head in the middle (0) to the tail on the outside (1). */
function curlPoint({ x, y, radius }: DragonCurl, q: number, t: number): Point {
	const unit = radius / CURL_REACH;
	const angle = q * CURL_TURNS * Math.PI * 2;
	// The neck runs outwards first, then the turns widen evenly.
	const open = 1 - (1 - Math.min(1, angle / 2)) ** 2;
	// Slow breathing, and a wave that runs to the tail and grows on the way.
	const breath = 0.12 * Math.sin(t * 1.1);
	const wave = 0.35 * q * Math.sin(angle * 2.5 - t * 1.4);
	const r = (CURL_CORE + breath) * open + CURL_PITCH * (angle / (Math.PI * 2)) + wave;
	return [x + (Math.cos(angle) * r + CURL_HEAD_X) * unit, y + Math.sin(angle) * r * unit];
}

/**
 * The ring angle where a flight that starts at time `t` leaves the ring. While the head crosses the media to
 * the left, it first rounds the left side, because a turn back to the curl would be too sharp. Keep the angle
 * for the whole flight: it jumps from one start time to the next.
 */
export function ringExit(t: number): number {
	const angle = t * SPEED;
	const turn = angle % (Math.PI * 2);
	return turn > 0.8 && turn < 3.4 ? angle - turn + 3.4 : angle;
}

/**
 * The spine at time `t` (seconds), from the head to the tail. The dragon slides along one path: the ring, then
 * a bridge, then the curl from its outer end to the middle. `flight` 0 is on the ring and 1 is curled up.
 * Positions on the path count in body lengths from the place of the head on the ring.
 */
export function dragonSpine(
	ring: DragonRing,
	t: number,
	curl: DragonCurl | null = null,
	flight = 0,
	exit = ringExit(t),
): SpineStep[] {
	const start = t * SPEED;
	const leave = Math.max(exit, start);
	const lead = (leave - start) / DRAGON_LENGTH;
	const ringPoint = (at: number): Point => {
		const angle = start + at * DRAGON_LENGTH;
		const z = Math.sin(angle);
		// The body waves up and down, but not at the sides, where it passes the panel edge.
		const wave = 0.55 * ring.unit * Math.sin(angle * 3 + t * 0.8) * Math.abs(z);
		return [
			ring.x + Math.cos(angle) * ring.radius,
			ring.y + z * (z > 0 ? ring.near : ring.far) + wave,
		];
	};

	let bridge = 0;
	let pathPoint = ringPoint;
	if (curl && flight > 0) {
		const [x0, y0] = ringPoint(lead);
		const [x1, y1] = curlPoint(curl, 1, t);
		const [beforeX, beforeY] = curlPoint(curl, 0.99, t);
		// Speeds at both ends in pixels per body length. The bridge keeps them, so the path has no corner and
		// the body does not stretch. `reach` blends the two halves of the ring, so it never jumps.
		const reach = mix(ring.far, ring.near, (1 + Math.sin(leave)) / 2);
		const vx0 = -Math.sin(leave) * ring.radius * DRAGON_LENGTH;
		const vy0 = Math.cos(leave) * reach * DRAGON_LENGTH;
		const vx1 = (beforeX - x1) * 100;
		const vy1 = (beforeY - y1) * 100;
		bridge = (2 * Math.hypot(x1 - x0, y1 - y0)) / (Math.hypot(vx0, vy0) + Math.hypot(vx1, vy1));
		// A cubic Hermite curve from the ring to the outer end of the curl.
		const hermite = (p0: number, v0: number, p1: number, v1: number, u: number) =>
			mix(p0, p1, smooth(u)) + bridge * u * (1 - u) * (v0 * (1 - u) - v1 * u);
		pathPoint = (at) => {
			if (at <= lead) return ringPoint(at);
			if (at >= lead + bridge) return curlPoint(curl, 1 + lead + bridge - at, t);
			const u = (at - lead) / bridge;
			return [hermite(x0, vx0, x1, vx1, u), hermite(y0, vy0, y1, vy1, u)];
		};
	}

	const head = flight * (lead + bridge + 1);
	const slope = (z: number) => (z > 0 ? ring.near : ring.far) / ring.radius;
	return Array.from({ length: SPINE_STEPS + 1 }, (_, i) => {
		const q = i / SPINE_STEPS;
		const at = head - q;
		const [x, y] = pathPoint(at);
		const [nextX, nextY] = pathPoint(at + 0.002);
		const length = Math.hypot(nextX - x, nextY - y) || 1;
		const forwardX = (nextX - x) / length;
		const forwardY = (nextY - y) / length;
		// `away` is 0 on the ring and 1 in the curl.
		const away = at <= lead ? 0 : at >= lead + bridge ? 1 : smooth((at - lead) / bridge);
		const angle = start + Math.min(at, lead) * DRAGON_LENGTH;
		const z = Math.sin(angle);
		const turn = Math.cos(angle);
		return {
			x,
			y,
			// The bridge leaves the far half above the panel, so it can always pass in front.
			front: at > lead || z >= 0,
			onRing: at <= lead,
			unit: mix(ring.unit * (1 + 0.28 * z), curl ? curl.radius / CURL_REACH : 0, away),
			// In the curl, the head lies on top and each turn lies on the next one.
			depth: mix(z, i === 0 ? 1 : -q, away),
			shade: mix(0.81 + 0.19 * z, 1, away),
			normalX: -forwardY,
			normalY: forwardX,
			// The ring is seen in perspective and the curl from above.
			alongX: mix(-z, forwardX, away),
			alongY: mix(turn * slope(z), forwardY, away),
			upX: mix(0, -forwardY, away),
			upY: mix(-0.95, forwardX, away),
			sideX: mix(-turn, 0, away),
			sideY: mix(-z * slope(z), -0.15, away),
			turnAlong: 0.08 * turn * (1 - away),
			turnSide: -0.08 * z * (1 - away),
		};
	});
}

export type PlacedDot = {
	x: number;
	y: number;
	front: boolean;
	onRing: boolean;
	depth: number;
	light: number;
};

/** Screen position of one dot. Writes to `out`, because it runs for every dot on every frame. */
export function placeDragonDot(
	point: DragonPoint,
	spine: readonly SpineStep[],
	out: PlacedDot,
): void {
	const step = spine[Math.round((point.s / DRAGON_LENGTH) * SPINE_STEPS)]!;
	const size = step.unit * point.size;
	out.front = step.front;
	out.onRing = step.onRing;
	if (point.across === null) {
		const { along, up, side } = point;
		out.x = step.x + (along * step.alongX + up * step.upX + side * step.sideX) * size;
		out.y = step.y + (along * step.alongY + up * step.upY + side * step.sideY) * size;
		// The head is one layer, so it stays clean when it turns. Legs pass in front of and behind the body.
		const turn = point.s === 0 ? 0 : along * step.turnAlong + side * step.turnSide;
		out.depth = step.depth + turn + point.lift;
		out.light = point.tone * step.shade;
	} else {
		// The body always turns its lit side to the visitor, so no dot is spent on a hidden face.
		const { across } = point;
		const { normalX, normalY } = step;
		const facing = Math.sqrt(1 - across * across);
		out.x = step.x + normalX * across * size;
		out.y = step.y + normalY * across * size;
		out.depth = step.depth + 0.02 * facing;
		const lit = (-0.45 * normalX - 0.62 * normalY) * across + 0.64 * facing;
		out.light =
			(0.16 + 0.84 * Math.max(0, lit)) * (0.88 + 0.12 * Math.cos(point.s * 46)) * step.shade;
	}
}
