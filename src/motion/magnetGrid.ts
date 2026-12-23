import { canvasLoop } from './canvasLoop.ts';
import { effectsAllowed, MEDIA } from './reduced.ts';
import type { MotionMatchMedia } from './index.ts';

const SPACING = 24;
const PULL_RADIUS = 160;

/**
 * A dot grid under the text of `div[data-magnet-grid]` panels. Dots near the pointer move towards
 * it, grow and turn to the accent colour.
 */
export function initMagnetGrid(mm: MotionMatchMedia): void {
	mm.add({ full: MEDIA.full, fine: MEDIA.fine }, (c) => {
		if (!c.conditions?.full || !c.conditions?.fine || !effectsAllowed()) return;
		const detaches: (() => void)[] = [];
		for (const panel of document.querySelectorAll<HTMLElement>('div[data-magnet-grid]')) {
			const detach = attachGrid(panel);
			if (detach) detaches.push(detach);
		}
		return () => {
			for (const detach of detaches) detach();
		};
	});
}

function attachGrid(panel: HTMLElement): (() => void) | null {
	const card = panel.firstElementChild;
	if (!card) return null;
	const canvas = document.createElement('canvas');
	canvas.dataset.dots = 'grid';
	canvas.setAttribute('aria-hidden', 'true');
	// Inside the isolated card, -z-10 paints above the card background and below its text.
	canvas.className = 'pointer-events-none absolute inset-0 -z-10 h-full w-full';
	card.append(canvas);

	const pointer = { x: 0, y: 0 };
	let hovering = false;
	// How strong the magnet is, 0..1. It eases in and out so the dots do not jump.
	let strength = 0;

	const loop = canvasLoop({
		canvas,
		watch: [panel],
		draw: (g, _now, colors) => {
			const width = canvas.clientWidth;
			const height = canvas.clientHeight;
			g.clearRect(0, 0, width, height);
			strength += ((hovering ? 1 : 0) - strength) * 0.12;
			const settled = !hovering && strength < 0.005;
			if (settled) strength = 0;

			for (let x = SPACING / 2; x < width; x += SPACING) {
				for (let y = SPACING / 2; y < height; y += SPACING) {
					const d = strength ? Math.hypot(pointer.x - x, pointer.y - y) : PULL_RADIUS;
					const fall = d < PULL_RADIUS ? (1 - d / PULL_RADIUS) ** 2 * strength : 0;
					const side = 2 + 4 * fall;
					g.fillStyle = fall > 0.05 ? colors.accent : colors.bg;
					g.globalAlpha = 0.18 + 0.82 * fall;
					g.fillRect(
						x + (pointer.x - x) * fall * 0.5 - side / 2,
						y + (pointer.y - y) * fall * 0.5 - side / 2,
						side,
						side,
					);
				}
			}
			return !settled;
		},
	});
	if (!loop) {
		canvas.remove();
		return null;
	}

	const onMove = (event: PointerEvent) => {
		const rect = canvas.getBoundingClientRect();
		// The panel is scaled by ctaScale.ts, so convert screen pixels back to canvas pixels.
		pointer.x = ((event.clientX - rect.left) * canvas.clientWidth) / rect.width;
		pointer.y = ((event.clientY - rect.top) * canvas.clientHeight) / rect.height;
		hovering = true;
		loop.wake();
	};
	const onLeave = () => {
		hovering = false;
		loop.wake();
	};
	panel.addEventListener('pointermove', onMove);
	panel.addEventListener('pointerleave', onLeave);

	return () => {
		panel.removeEventListener('pointermove', onMove);
		panel.removeEventListener('pointerleave', onLeave);
		loop.destroy();
	};
}
