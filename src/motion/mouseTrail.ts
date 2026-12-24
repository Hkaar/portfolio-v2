import { canvasDpr, onQualityChange } from './quality.ts';
import { MEDIA, motionAllowed } from './reduced.ts';
import type { MotionMatchMedia } from './index.ts';

const MAX_POINTS = 40;
const LIFE_MS = 600;

/**
 * Pointer trail for `div[data-trail]` panels: a pointer-transparent canvas draws fading dots at
 * the last pointer positions, in the accent colour. The frame loop runs only while dots are alive,
 * the panel is on screen and the tab is visible, so an idle panel costs nothing per frame.
 */
export function initMouseTrail(mm: MotionMatchMedia): void {
	mm.add({ full: MEDIA.full, fine: MEDIA.fine }, (c) => {
		if (!c.conditions?.full || !c.conditions?.fine || !motionAllowed()) return;
		const detaches: (() => void)[] = [];
		for (const panel of document.querySelectorAll<HTMLElement>('div[data-trail]')) {
			const detach = attachTrail(panel);
			if (detach) detaches.push(detach);
		}
		return () => {
			for (const detach of detaches) detach();
		};
	});
}

function attachTrail(panel: HTMLElement): (() => void) | null {
	const canvas = document.createElement('canvas');
	canvas.dataset.trail = '';
	canvas.setAttribute('aria-hidden', 'true');
	canvas.className = 'pointer-events-none absolute inset-0 h-full w-full';
	const g = canvas.getContext('2d');
	if (!g) return null;
	panel.append(canvas);

	const points: { x: number; y: number; t: number }[] = [];
	let accent = '';
	let frame = 0;
	let onScreen = false;

	const refreshAccent = () => {
		accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
	};
	refreshAccent();

	const resize = () => {
		const dpr = canvasDpr();
		canvas.width = Math.round(panel.clientWidth * dpr);
		canvas.height = Math.round(panel.clientHeight * dpr);
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
	};
	const ro = new ResizeObserver(resize);
	ro.observe(panel);
	const offQualityChange = onQualityChange(resize);

	const draw = (now: number) => {
		frame = 0;
		g.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
		let alive = 0;
		for (const p of points) {
			const life = 1 - (now - p.t) / LIFE_MS;
			if (life <= 0) continue;
			points[alive++] = p;
			g.globalAlpha = life;
			g.fillStyle = accent;
			g.beginPath();
			g.arc(p.x, p.y, 3 + 8 * (1 - life), 0, Math.PI * 2);
			g.fill();
		}
		points.length = alive;
		if (alive) frame = requestAnimationFrame(draw);
	};

	// Starts the loop when there is something to draw, and stops it (clearing the canvas) when the
	// panel leaves the screen or the tab is hidden.
	const sync = () => {
		if (!onScreen || document.hidden) {
			cancelAnimationFrame(frame);
			frame = 0;
			points.length = 0;
			g.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
			return;
		}
		if (!frame && points.length) frame = requestAnimationFrame(draw);
	};

	const onMove = (event: PointerEvent) => {
		const rect = canvas.getBoundingClientRect();
		points.push({
			x: event.clientX - rect.left,
			y: event.clientY - rect.top,
			t: performance.now(),
		});
		if (points.length > MAX_POINTS) points.shift();
		sync();
	};
	panel.addEventListener('pointermove', onMove);

	const io = new IntersectionObserver(([entry]) => {
		onScreen = entry?.isIntersecting ?? false;
		sync();
	});
	io.observe(panel);
	document.addEventListener('visibilitychange', sync);

	// The accent comes from CSS variables, so re-read it when the theme attribute changes.
	const mo = new MutationObserver(refreshAccent);
	mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

	return () => {
		cancelAnimationFrame(frame);
		panel.removeEventListener('pointermove', onMove);
		document.removeEventListener('visibilitychange', sync);
		io.disconnect();
		ro.disconnect();
		mo.disconnect();
		offQualityChange();
		canvas.remove();
	};
}
