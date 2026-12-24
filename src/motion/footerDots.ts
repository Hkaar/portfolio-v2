import { holidayPoints } from '../lib/dots.ts';
import { canvasLoop } from './canvasLoop.ts';
import { currentHoliday } from './holiday.ts';
import { effectsAllowed, MEDIA } from './reduced.ts';
import type { MotionMatchMedia } from './index.ts';

const PUSH_RADIUS = 90;
/** How long the dots hold a holiday shape after a click. */
const HOLD_MS = 1600;

type Dot = { hx: number; hy: number; x: number; y: number; vx: number; vy: number };

/**
 * Draws the `[data-footer-dots]` wordmark as dots that the pointer pushes away and a click scatters.
 * During a holiday, the scattered dots gather into the holiday shape before they go home.
 * The text stays in the DOM and turns transparent only once the dots exist.
 */
export function initFooterDots(mm: MotionMatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !effectsAllowed()) return;
		const detaches: (() => void)[] = [];
		for (const mark of document.querySelectorAll<HTMLElement>('[data-footer-dots]')) {
			const detach = attachWordmark(mark);
			if (detach) detaches.push(detach);
		}
		return () => {
			for (const detach of detaches) detach();
		};
	});
}

/**
 * Samples the wordmark into dot positions. Each character is drawn where the browser laid it out,
 * so the dots follow any line wrap or font.
 */
function samplePoints(mark: HTMLElement, canvas: HTMLCanvasElement, gap: number): Dot[] {
	const width = canvas.clientWidth;
	const height = canvas.clientHeight;
	const offscreen = document.createElement('canvas');
	offscreen.width = width;
	offscreen.height = height;
	const g = offscreen.getContext('2d', { willReadFrequently: true });
	if (!g || !width || !height) return [];

	const style = getComputedStyle(mark);
	g.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
	g.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
	const origin = canvas.getBoundingClientRect();
	const range = document.createRange();
	for (const node of mark.childNodes) {
		if (node.nodeType !== Node.TEXT_NODE) continue;
		let offset = 0;
		for (const char of node.textContent ?? '') {
			range.setStart(node, offset);
			offset += char.length;
			range.setEnd(node, offset);
			if (!char.trim()) continue;
			const rect = range.getBoundingClientRect();
			const metrics = g.measureText(char);
			const ascent = metrics.fontBoundingBoxAscent;
			const descent = metrics.fontBoundingBoxDescent;
			g.fillText(
				char,
				rect.left - origin.left,
				rect.top - origin.top + (rect.height - ascent - descent) / 2 + ascent,
			);
		}
	}

	const pixels = g.getImageData(0, 0, width, height).data;
	const dots: Dot[] = [];
	for (let y = Math.floor(gap / 2); y < height; y += gap) {
		for (let x = Math.floor(gap / 2); x < width; x += gap) {
			if (pixels[(y * width + x) * 4 + 3]! <= 128) continue;
			dots.push({
				hx: x,
				hy: y,
				x: x + (Math.random() * 2 - 1) * 40,
				y: y + (Math.random() * 2 - 1) * 40,
				vx: 0,
				vy: 0,
			});
		}
	}
	return dots;
}

function attachWordmark(mark: HTMLElement): (() => void) | null {
	const canvas = document.createElement('canvas');
	canvas.dataset.dots = 'footer';
	canvas.setAttribute('aria-hidden', 'true');
	// Taller than the text box, so ascenders and descenders are not cut off.
	canvas.className =
		'absolute left-0 -top-[0.25em] h-[calc(100%+0.5em)] w-full cursor-pointer touch-pan-y';
	const holiday = currentHoliday();
	if (holiday) canvas.dataset.holiday = holiday;
	mark.append(canvas);

	let dots: Dot[] = [];
	let gap = 4;
	let pointer: { x: number; y: number } | null = null;
	let destroyed = false;
	/** Holiday shape around the last click: one target per dot, held until `until`. */
	let burst: { targets: { x: number; y: number; light: number }[]; until: number } | null = null;

	const build = () => {
		gap = Math.max(4, Math.round(canvas.clientWidth / 240));
		dots = samplePoints(mark, canvas, gap);
		burst = null;
		mark.toggleAttribute('data-dots-ready', dots.length > 0);
	};

	const loop = canvasLoop({
		canvas,
		watch: [canvas],
		resize: () => {
			build();
			// A web font that is still loading gives wrong glyph shapes; sample again when it lands.
			if (document.fonts.status === 'loading') {
				void document.fonts.ready.then(() => {
					if (destroyed) return;
					build();
					loop?.wake();
				});
			}
		},
		draw: (g, now, colors) => {
			g.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
			const side = gap * 0.72;
			let moving = false;
			if (burst && now >= burst.until) burst = null;
			for (const [i, dot] of dots.entries()) {
				const target = burst?.targets[i];
				if (pointer) {
					const dx = dot.x - pointer.x;
					const dy = dot.y - pointer.y;
					const d2 = dx * dx + dy * dy;
					if (d2 < PUSH_RADIUS ** 2 && d2 > 0) {
						const force = ((1 - d2 / PUSH_RADIUS ** 2) ** 2 * 2.6) / Math.sqrt(d2);
						dot.vx += dx * force;
						dot.vy += dy * force;
					}
				}
				// Spring to the holiday shape or back home, with damping.
				dot.vx = (dot.vx + ((target?.x ?? dot.hx) - dot.x) * 0.04) * 0.85;
				dot.vy = (dot.vy + ((target?.y ?? dot.hy) - dot.y) * 0.04) * 0.85;
				dot.x += dot.vx;
				dot.y += dot.vy;
				const away = Math.hypot(dot.x - dot.hx, dot.y - dot.hy);
				if (away >= 0.5 || Math.hypot(dot.vx, dot.vy) >= 0.05) moving = true;
				g.fillStyle = away > 8 ? colors.accent : colors.bg;
				const size = target ? side * (0.5 + 0.5 * target.light) : side;
				g.fillRect(dot.x - size / 2, dot.y - size / 2, size, size);
			}
			// Stop the loop once every dot is home and nothing can push it.
			return moving || pointer !== null || burst !== null;
		},
	});
	if (!loop) {
		canvas.remove();
		return null;
	}

	const onMove = (event: PointerEvent) => {
		const rect = canvas.getBoundingClientRect();
		pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
		loop.wake();
	};
	const onLeave = () => {
		pointer = null;
	};
	const onClick = (event: MouseEvent) => {
		for (const dot of dots) {
			const angle = Math.random() * Math.PI * 2;
			const force = 6 + Math.random() * 22;
			dot.vx += Math.cos(angle) * force;
			dot.vy += Math.sin(angle) * force;
		}
		if (holiday) {
			const rect = canvas.getBoundingClientRect();
			const w = canvas.clientWidth;
			const h = canvas.clientHeight;
			const radius = Math.min(w, h) * 0.45;
			const cx = Math.min(w - radius, Math.max(radius, event.clientX - rect.left));
			const cy = Math.min(h - radius, Math.max(radius, event.clientY - rect.top));
			// Snap to the wordmark grid, so the shape is made of clean squares too.
			const snap = (value: number) => Math.round(value / gap) * gap;
			burst = {
				targets: holidayPoints(holiday, dots.length, Math.random).map(({ p, light }) => ({
					x: snap(cx + p[0] * radius),
					y: snap(cy + p[1] * radius),
					light,
				})),
				until: performance.now() + HOLD_MS,
			};
		}
		loop.wake();
	};
	canvas.addEventListener('pointermove', onMove);
	canvas.addEventListener('pointerleave', onLeave);
	canvas.addEventListener('click', onClick);

	return () => {
		destroyed = true;
		canvas.removeEventListener('pointermove', onMove);
		canvas.removeEventListener('pointerleave', onLeave);
		canvas.removeEventListener('click', onClick);
		mark.removeAttribute('data-dots-ready');
		loop.destroy();
	};
}
