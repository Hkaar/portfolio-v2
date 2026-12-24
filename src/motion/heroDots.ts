import { clamp01, holidayPoints, morphAmount, seededRandom, spherePoints } from '../lib/dots.ts';
import { dragonPoints, dragonSpine, placeDragonDot, type PlacedDot } from '../lib/dragon.ts';
import { canvasLoop } from './canvasLoop.ts';
import { currentHoliday } from './holiday.ts';
import { canvasDpr, quality } from './quality.ts';
import { effectsAllowed, MEDIA } from './reduced.ts';
import type { Quality } from '../lib/quality.ts';
import type { MotionMatchMedia } from './index.ts';

/** Dots and halftone cell size per quality level. Fewer dots get larger cells, so shapes stay filled. */
const DOTS_WIDE: Record<Quality, { count: number; cell: number }> = {
	high: { count: 5000, cell: 7 },
	medium: { count: 3000, cell: 9 },
	low: { count: 1700, cell: 12 },
};
const DOTS_NARROW: Record<Quality, { count: number; cell: number }> = {
	high: { count: 2200, cell: 6 },
	medium: { count: 1600, cell: 7 },
	low: { count: 1250, cell: 8 },
};
const REPEL_RADIUS = 140;
const BURST_RADIUS = 300;
const SPRING = 0.014;
const DAMPING = 0.92;

/** Halftone tones: square side as a share of the cell, and opacity. */
const TONE_SIDE = [0.42, 0.6, 0.75, 0.85] as const;
const TONE_ALPHA = [0.3, 0.55, 0.8, 1] as const;

/** Light direction `normalise(-0.45, -0.55, 0.7)`. */
const LIGHT_LENGTH = Math.hypot(-0.45, -0.55, 0.7);
const LX = -0.45 / LIGHT_LENGTH;
const LY = -0.55 / LIGHT_LENGTH;
const LZ = 0.7 / LIGHT_LENGTH;

/** One halftone layer: the brightness of each cell, and the rank of the dot that set it. */
type Layer = { light: Float32Array; rank: Float32Array };

/**
 * A dragon of square dots that circles the hero media, or a holiday shape during a holiday. On scroll to
 * the bio section the same dots fly over and form a sphere. The dots live on one viewport-sized canvas
 * behind the page; a second canvas in the media panel draws the half of the dragon that passes in front.
 */
export function initHeroDots(mm: MotionMatchMedia): void {
	mm.add({ full: MEDIA.full, fine: MEDIA.fine, desktop: MEDIA.desktop }, (c) => {
		if (!c.conditions?.full || !effectsAllowed()) return;
		return attachHeroDots(!!c.conditions.desktop, !!c.conditions.fine);
	});
}

function attachHeroDots(wide: boolean, fine: boolean): (() => void) | undefined {
	const panel = document.querySelector('[data-section="heroSection"] [data-hero-media]');
	if (!panel) return;
	const about = document.querySelector('[data-section="aboutSection"]');

	const canvas = document.createElement('canvas');
	canvas.dataset.dots = 'hero';
	canvas.setAttribute('aria-hidden', 'true');
	canvas.className =
		'pointer-events-none absolute top-0 left-0 -z-10 h-lvh w-full will-change-transform';
	const holiday = currentHoliday();
	if (holiday) canvas.dataset.holiday = holiday;
	const maxDpr = wide ? 2 : 1.5;
	// The near half of the dragon. It goes below the showreel button, so the button stays visible and clickable.
	const frontCanvas = holiday ? null : document.createElement('canvas');
	const frontContext = frontCanvas?.getContext('2d') ?? null;
	if (frontCanvas) {
		frontCanvas.dataset.dots = 'hero-front';
		frontCanvas.setAttribute('aria-hidden', 'true');
		frontCanvas.className = 'pointer-events-none absolute inset-0 h-full w-full';
	}

	const random = seededRandom(7);
	const levels = wide ? DOTS_WIDE : DOTS_NARROW;

	/** `spread` 1 starts the dots scattered, so they fly in; 0 starts them on the shape. */
	const createParticles = (count: number, spread: number) => {
		const flat = holiday ? holidayPoints(holiday, count, random) : null;
		const dragon = holiday ? null : dragonPoints(count, random);
		// Each dot has a place on both shapes and a spring offset from it. `lag` staggers the dots, so
		// the morph does not move as one block.
		return spherePoints(count).map((s, i) => ({
			s,
			flat: flat?.[i] ?? null,
			dragon: dragon?.[i] ?? null,
			lag: random(),
			ox: (random() * 2 - 1) * 600 * spread,
			oy: (random() * 2 - 1) * 400 * spread,
			vx: 0,
			vy: 0,
			x: 0,
			y: 0,
		}));
	};

	let level = quality();
	let cell = levels[level].cell;
	let particles = createParticles(levels[level].count, 1);
	let columns = 0;
	let rows = 0;
	const createLayer = (): Layer => ({
		light: new Float32Array(columns * rows),
		rank: new Float32Array(columns * rows).fill(-Infinity),
	});
	let back = createLayer();
	let front = createLayer();
	const sizeGrid = (width: number, height: number) => {
		columns = Math.ceil(width / cell);
		rows = Math.ceil(height / cell);
		back = createLayer();
		front = createLayer();
	};
	const placed: PlacedDot = { x: 0, y: 0, z: 0, depth: 0, light: 0 };

	/** Draws one layer and empties it. `left` and `top` are the position of the canvas in the viewport. */
	const paint = (
		g: CanvasRenderingContext2D,
		layer: Layer,
		left: number,
		top: number,
		alpha: number,
	) => {
		for (let index = 0; index < layer.light.length; index += 1) {
			const v = layer.light[index]!;
			if (v < 0.05) continue;
			const tone = v > 0.85 ? 3 : v > 0.6 ? 2 : v > 0.3 ? 1 : 0;
			const side = cell * TONE_SIDE[tone];
			g.globalAlpha = alpha * TONE_ALPHA[tone];
			g.fillRect(
				(index % columns) * cell + (cell - side) / 2 - left,
				Math.floor(index / columns) * cell + (cell - side) / 2 - top,
				side,
				side,
			);
		}
		layer.light.fill(0);
		layer.rank.fill(-Infinity);
	};
	let pointer: { x: number; y: number } | null = null;

	const draw = (g: CanvasRenderingContext2D, now: number, accent: string) => {
		const width = canvas.clientWidth;
		const height = canvas.clientHeight;
		if (level !== quality()) {
			level = quality();
			cell = levels[level].cell;
			particles = createParticles(levels[level].count, 0);
			sizeGrid(width, height);
		}
		g.clearRect(0, 0, width, height);
		// The canvas is part of the page and moves to the viewport on each frame. Touch scrolling runs ahead of
		// JS; between frames the browser then scrolls the dots together with the hero, so they do not trail it.
		// The limit keeps the canvas inside the document, so it can never make the page longer.
		const top = Math.min(window.scrollY, document.documentElement.scrollHeight - height);
		canvas.style.transform = `translateY(${top}px)`;

		const t = now / 1000;
		const vh = height;
		const panelRect = panel.getBoundingClientRect();
		const aboutRect = about?.getBoundingClientRect();

		// `m` is the morph amount. It follows the scroll position, so it also runs backwards.
		const m = aboutRect
			? Math.min(morphAmount(aboutRect.top, vh), clamp01(window.scrollY / (vh * 0.5)))
			: 0;
		let alpha = clamp01((aboutRect ?? panelRect).bottom / (vh * 0.5));
		// On narrow screens the sphere sits behind the bio text, so it is fainter.
		if (!wide) alpha *= 1 - 0.65 * m;

		const shapeX = panelRect.left + panelRect.width / 2;
		const flatY = panelRect.top + panelRect.height * 0.25;
		const flatR = wide
			? Math.min(panelRect.width * 0.28, vh * 0.36)
			: Math.min(panelRect.width * 0.42, vh * 0.28);
		const sphereX = aboutRect ? aboutRect.left + aboutRect.width * (wide ? 0.75 : 0.5) : shapeX;
		const sphereY = aboutRect ? aboutRect.top + aboutRect.height / 2 : flatY;
		const sphereR = aboutRect
			? Math.min(aboutRect.width * (wide ? 0.18 : 0.38), aboutRect.height * 0.4)
			: flatR;

		// The dragon's ring is centred on the top edge of the panel. The near half then crosses the media and
		// the far half stays above the panel, so the dragon passes behind the edge without a jump.
		const radius = wide ? Math.min(panelRect.width * 0.34, vh * 0.62) : panelRect.width * 0.4;
		const unit = radius * (wide ? 0.08 : 0.1);
		const near = panelRect.height * (wide ? 0.62 : 0.72);
		const far = Math.min(near, (panelRect.top + window.scrollY) * (wide ? 0.5 : 0.42));
		const spine =
			!holiday && m < 1
				? dragonSpine({ x: shapeX, y: panelRect.top, radius, near, far, unit }, t)
				: null;

		// A holiday shape only sways, so it stays upright and faces the visitor.
		const yaw = 0.5 * Math.sin(t * 0.3);
		const yawCos = Math.cos(yaw);
		const yawSin = Math.sin(yaw);
		const turnCos = Math.cos(t * 0.35);
		const turnSin = Math.sin(t * 0.35);

		for (const dot of particles) {
			const k = clamp01(m * 1.5 - dot.lag * 0.5);
			const eased = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
			let x = 0;
			let y = 0;
			let light = 0;
			let depth = 0;
			let inFront = false;

			if (eased < 1) {
				if (dot.dragon && spine) {
					placeDragonDot(dot.dragon, spine, unit, placed);
					({ x, y, light, depth } = placed);
					inFront = placed.z >= 0;
				} else if (dot.flat) {
					const [px, py] = dot.flat.p;
					const scale = flatR * (4 / (4 + px * yawSin)) * 0.9;
					x = shapeX + px * yawCos * scale;
					y = flatY + py * scale;
					light = dot.flat.light;
					depth = light;
				}
			}
			// Legs and whiskers stop at the panel's lower edge, so they never run behind the text below it.
			const hidden = dot.dragon !== null && eased === 0 && y > panelRect.bottom;

			if (eased > 0) {
				const [sx, sy, sz] = dot.s;
				const rx = sx * turnCos + sz * turnSin;
				const rz = sz * turnCos - sx * turnSin;
				const scale = sphereR * (4 / (4 - rz)) * 0.9;
				const sphereLight =
					(0.12 + 0.88 * Math.max(0, rx * LX + sy * LY + rz * LZ)) * (rz < -0.2 ? 0.5 : 1);
				x += (sphereX + rx * scale - x) * eased;
				y += (sphereY + sy * scale - y) * eased;
				light += (sphereLight - light) * eased;
				// Dots arc sideways in flight.
				x += Math.sin(eased * Math.PI) * (dot.lag - 0.5) * vh * 0.1;
			}

			if (pointer) {
				const dx = x + dot.ox - pointer.x;
				const dy = y + dot.oy - pointer.y;
				const d2 = dx * dx + dy * dy;
				if (d2 < REPEL_RADIUS ** 2 && d2 > 0) {
					const force = ((1 - d2 / REPEL_RADIUS ** 2) ** 2 * 2.4) / Math.sqrt(d2);
					dot.vx += dx * force;
					dot.vy += dy * force;
				}
			}
			// Spring back to the shape, with damping.
			dot.vx = (dot.vx - dot.ox * SPRING) * DAMPING;
			dot.vy = (dot.vy - dot.oy * SPRING) * DAMPING;
			dot.ox += dot.vx;
			dot.oy += dot.vy;
			dot.x = x + dot.ox;
			dot.y = y + dot.oy;

			// Halftone: each cell shows one dot, so the shape stays a clean grid of squares. The nearest dot
			// wins on the dragon, the brightest one on the sphere.
			if (hidden) continue;
			const column = Math.floor(dot.x / cell);
			const row = Math.floor(dot.y / cell);
			if (column < 0 || row < 0 || column >= columns || row >= rows) continue;
			const index = row * columns + column;
			const rank = depth + (light - depth) * eased;
			if (rank > back.rank[index]!) {
				back.rank[index] = rank;
				back.light[index] = light;
			}
			if (inFront && rank > front.rank[index]!) {
				front.rank[index] = rank;
				front.light[index] = light;
			}
		}

		g.fillStyle = accent;
		paint(g, back, 0, 0, alpha);
		if (!frontCanvas || !frontContext) return;
		const dpr = canvasDpr(maxDpr);
		const frontWidth = Math.round(frontCanvas.clientWidth * dpr);
		const frontHeight = Math.round(frontCanvas.clientHeight * dpr);
		if (frontCanvas.width !== frontWidth || frontCanvas.height !== frontHeight) {
			frontCanvas.width = frontWidth;
			frontCanvas.height = frontHeight;
		}
		frontContext.setTransform(dpr, 0, 0, dpr, 0, 0);
		frontContext.clearRect(0, 0, frontCanvas.clientWidth, frontCanvas.clientHeight);
		frontContext.fillStyle = accent;
		const frontRect = frontCanvas.getBoundingClientRect();
		paint(frontContext, front, frontRect.left, frontRect.top, alpha);
	};

	document.body.append(canvas);
	if (frontCanvas) {
		const button = panel.querySelector('[data-showreel]');
		if (button) button.before(frontCanvas);
		else panel.append(frontCanvas);
	}
	const loop = canvasLoop({
		canvas,
		watch: about ? [panel, about] : [panel],
		maxDpr,
		resize: sizeGrid,
		draw: (g, now, colors) => {
			draw(g, now, colors.accent);
			return true;
		},
	});
	if (!loop) {
		canvas.remove();
		frontCanvas?.remove();
		return;
	}
	document.documentElement.dataset.heroDots = '';

	const onMove = (event: PointerEvent) => {
		pointer = { x: event.clientX, y: event.clientY };
	};
	const onLeave = () => {
		pointer = null;
	};
	// A click on empty space throws the nearby dots outwards. Clicks on controls do not.
	const onClick = (event: MouseEvent) => {
		const target = event.target as Element | null;
		if (target?.closest('a,button,input,select,textarea,label,summary,dialog,[role="button"]')) {
			return;
		}
		for (const dot of particles) {
			const dx = dot.x - event.clientX;
			const dy = dot.y - event.clientY;
			const d = Math.hypot(dx, dy);
			if (d >= BURST_RADIUS) continue;
			const angle = Math.atan2(dy, dx) + (random() * 2 - 1) * 0.7;
			const force = (6 + random() * 18) * (1 - d / BURST_RADIUS);
			dot.vx += Math.cos(angle) * force;
			dot.vy += Math.sin(angle) * force;
		}
	};
	if (fine) {
		window.addEventListener('pointermove', onMove);
		document.documentElement.addEventListener('pointerleave', onLeave);
		window.addEventListener('click', onClick);
	}

	return () => {
		window.removeEventListener('pointermove', onMove);
		document.documentElement.removeEventListener('pointerleave', onLeave);
		window.removeEventListener('click', onClick);
		delete document.documentElement.dataset.heroDots;
		loop.destroy();
		frontCanvas?.remove();
	};
}
