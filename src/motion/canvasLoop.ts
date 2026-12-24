/**
 * Shared frame loop for the dot canvases: sizes the backing store, runs `requestAnimationFrame` only
 * while something watched is on screen and the tab is visible, and follows theme changes. It also
 * reports frame times, so a slow device gets a lower quality level.
 */

import { canvasDpr, onQualityChange, reportFrame } from './quality.ts';

export type DotColors = { accent: string; fg: string; bg: string };

export function canvasLoop(options: {
	/** Already inserted by the caller and sized by CSS. */
	canvas: HTMLCanvasElement;
	/** Frames run only while at least one of these is on screen. */
	watch: Element[];
	/** Upper limit for the backing store scale. */
	maxDpr?: number;
	/** Called with CSS pixels after sizing and after theme or accessibility changes. */
	resize?: (width: number, height: number) => void;
	/** Return true to request another frame. */
	draw: (g: CanvasRenderingContext2D, now: number, colors: DotColors) => boolean;
}): { wake: () => void; destroy: () => void } | null {
	const { canvas, watch } = options;
	const g = canvas.getContext('2d');
	if (!g) return null;

	let colors: DotColors = { accent: '', fg: '', bg: '' };
	let frame = 0;
	/** Time of the previous frame while the loop runs without a break, otherwise 0. */
	let last = 0;
	const visible = new Set<Element>();
	const running = () => visible.size > 0 && !document.hidden;

	const readColors = () => {
		const style = getComputedStyle(document.documentElement);
		const read = (name: string) => style.getPropertyValue(name).trim();
		colors = { accent: read('--accent'), fg: read('--fg'), bg: read('--bg') };
	};

	const tick = (now: number) => {
		frame = 0;
		// Before drawing: a quality change resizes the canvas, which also clears it.
		if (last) reportFrame(now - last);
		const more = options.draw(g, now, colors);
		last = more ? now : 0;
		if (more) wake();
	};

	// A frame loop: each frame asks for the next one only while `draw` says there is more to move.
	const wake = () => {
		if (!frame && running()) frame = requestAnimationFrame(tick);
	};

	const sync = () => {
		if (running()) return wake();
		cancelAnimationFrame(frame);
		frame = 0;
		last = 0;
		g.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
	};

	const fit = () => {
		const dpr = canvasDpr(options.maxDpr ?? 2);
		canvas.width = Math.round(canvas.clientWidth * dpr);
		canvas.height = Math.round(canvas.clientHeight * dpr);
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		wake();
	};
	const resize = () => {
		fit();
		options.resize?.(canvas.clientWidth, canvas.clientHeight);
	};
	const offQualityChange = onQualityChange(fit);

	readColors();
	const ro = new ResizeObserver(resize);
	ro.observe(canvas);

	const io = new IntersectionObserver((entries) => {
		for (const entry of entries) {
			if (entry.isIntersecting) visible.add(entry.target);
			else visible.delete(entry.target);
		}
		sync();
	});
	for (const target of watch) io.observe(target);
	document.addEventListener('visibilitychange', sync);

	const mo = new MutationObserver(() => {
		readColors();
		options.resize?.(canvas.clientWidth, canvas.clientHeight);
		wake();
	});
	mo.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ['data-theme', 'data-a11y-contrast', 'data-a11y-font', 'data-a11y-text'],
	});

	return {
		wake,
		destroy: () => {
			cancelAnimationFrame(frame);
			document.removeEventListener('visibilitychange', sync);
			ro.disconnect();
			io.disconnect();
			mo.disconnect();
			offQualityChange();
			visible.clear();
			canvas.remove();
		},
	};
}
