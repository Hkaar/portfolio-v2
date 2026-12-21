import { motionAllowed } from './reduced.ts';

// Used when a page has too few marked positions (a post with no headings): the ticks then
// show plain scroll progress and are not clickable.
const FALLBACK_TICKS = 8;
// A target counts as "reached" once its top passes this share of the viewport height.
const READ_LINE = 0.4;
// Pointer travel (px) before a press on the rail becomes a drag instead of a click.
const DRAG_THRESHOLD = 4;

type Tick = { el: HTMLElement; target: HTMLElement | null };

function labelOf(target: HTMLElement): string {
	const heading = target.matches('h1, h2') ? target : target.querySelector('h1, h2');
	return (heading?.textContent ?? '').replace(/\s+/g, ' ').trim() || target.id;
}

/**
 * Fills the `[data-page-progress]` rail with one tick per target and marks the one the reader is on.
 * CSS sizes each tick from its `data-distance` to the active one. It is state, not animation: only
 * the CSS size transition moves, and that is switched off for reduced motion.
 * The rail is hidden below 1280px, where there is no room beside the content.
 * Dragging the rail scrubs the page: the pointer's height on the rail picks the position.
 */
export function initPageProgress(mm: gsap.MatchMedia): void {
	mm.add('(min-width: 1280px)', () => {
		const nav = document.querySelector<HTMLElement>('[data-page-progress]');
		const list = nav?.querySelector('ol');
		if (!nav || !list) return;

		const targets = [...document.querySelectorAll<HTMLElement>(nav.dataset.targets ?? '')];
		const interactive = targets.length >= 2;
		const ticks: Tick[] = [];
		const count = interactive ? targets.length : FALLBACK_TICKS;
		for (let i = 0; i < count; i++) {
			const item = document.createElement('li');
			const target = interactive ? targets[i] : null;
			const tick = document.createElement(interactive ? 'button' : 'span');
			if (tick instanceof HTMLButtonElement) {
				tick.type = 'button';
				const label = labelOf(targets[i]);
				tick.setAttribute('aria-label', label);
				tick.dataset.label = label;
				tick.addEventListener('click', () => {
					const header = parseFloat(
						getComputedStyle(document.documentElement).getPropertyValue('--header-h'),
					);
					const offset = (Number.isFinite(header) ? header : 0) * 16;
					window.scrollTo({
						top: targets[i].getBoundingClientRect().top + window.scrollY - offset,
						behavior: motionAllowed() ? 'smooth' : 'auto',
					});
				});
			}
			tick.className = 'page-progress-tick';
			tick.append(document.createElement('i'));
			item.append(tick);
			list.append(item);
			ticks.push({ el: tick, target });
		}
		// Position-only rails are decoration; assistive tech gets nothing from them.
		if (!interactive) nav.setAttribute('aria-hidden', 'true');
		nav.hidden = false;

		// Set while dragging, so the tick under the pointer stays active even when a later
		// section already sits above the read line.
		let dragIndex: number | null = null;

		const activeIndex = (): number => {
			if (dragIndex !== null) return dragIndex;
			const max = document.documentElement.scrollHeight - window.innerHeight;
			if (!interactive) {
				return max > 0 ? Math.round(Math.min(window.scrollY / max, 1) * (count - 1)) : 0;
			}
			if (max > 0 && window.scrollY >= max - 2) return count - 1;
			const line = window.innerHeight * READ_LINE;
			let active = 0;
			targets.forEach((target, i) => {
				if (target.getBoundingClientRect().top <= line) active = i;
			});
			return active;
		};

		let frame = 0;
		const update = () => {
			frame = 0;
			const active = activeIndex();
			ticks.forEach(({ el }, i) => {
				el.dataset.distance = String(Math.min(Math.abs(i - active), 3));
				if (i === active) el.setAttribute('aria-current', 'true');
				else el.removeAttribute('aria-current');
			});
		};
		const schedule = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		update();
		window.addEventListener('scroll', schedule, { passive: true });
		window.addEventListener('resize', schedule);

		// Drag to scrub. A press only becomes a drag after DRAG_THRESHOLD px, so a plain click on
		// a tick still jumps to its section. Pointer capture keeps the drag going outside the rail.
		let pressId: number | null = null;
		let startY = 0;
		let dragging = false;
		// True from the end of a drag until the click it produces has been swallowed.
		let suppressClick = false;
		const scrubTo = (clientY: number) => {
			const rect = list.getBoundingClientRect();
			const fraction = Math.min(Math.max((clientY - rect.top) / rect.height, 0), 1);
			const header = parseFloat(
				getComputedStyle(document.documentElement).getPropertyValue('--header-h'),
			);
			const max = document.documentElement.scrollHeight - window.innerHeight;
			let top: number;
			if (interactive) {
				const index = Math.min(Math.floor(fraction * count), count - 1);
				dragIndex = index;
				const offset = (Number.isFinite(header) ? header : 0) * 16;
				top = targets[index].getBoundingClientRect().top + window.scrollY - offset;
			} else {
				top = fraction * max;
			}
			// Instant, not smooth: the page must follow the pointer.
			window.scrollTo({ top: Math.min(Math.max(top, 0), Math.max(max, 0)), behavior: 'instant' });
			update();
		};
		const onDown = (event: PointerEvent) => {
			if (event.button !== 0) return;
			pressId = event.pointerId;
			startY = event.clientY;
		};
		const onMove = (event: PointerEvent) => {
			if (event.pointerId !== pressId) return;
			if (!dragging) {
				if (Math.abs(event.clientY - startY) < DRAG_THRESHOLD) return;
				dragging = true;
				nav.setPointerCapture(event.pointerId);
				nav.dataset.dragging = '';
			}
			scrubTo(event.clientY);
		};
		const onUp = (event: PointerEvent) => {
			if (event.pointerId !== pressId) return;
			pressId = null;
			if (!dragging) return;
			// The click for this release fires right after pointerup, before the timer. If none
			// comes (release off the press target), the flag must not swallow a later keyboard click.
			suppressClick = event.type === 'pointerup';
			if (suppressClick) setTimeout(() => (suppressClick = false));
			dragging = false;
			dragIndex = null;
			delete nav.dataset.dragging;
			update();
		};
		// The click that ends a drag must not also trigger a tick's jump.
		const onClick = (event: MouseEvent) => {
			if (!suppressClick) return;
			suppressClick = false;
			event.stopPropagation();
			event.preventDefault();
		};
		nav.addEventListener('pointerdown', onDown);
		nav.addEventListener('pointermove', onMove);
		nav.addEventListener('pointerup', onUp);
		nav.addEventListener('pointercancel', onUp);
		nav.addEventListener('click', onClick, true);

		return () => {
			nav.removeEventListener('pointerdown', onDown);
			nav.removeEventListener('pointermove', onMove);
			nav.removeEventListener('pointerup', onUp);
			nav.removeEventListener('pointercancel', onUp);
			nav.removeEventListener('click', onClick, true);
			delete nav.dataset.dragging;
			window.removeEventListener('scroll', schedule);
			window.removeEventListener('resize', schedule);
			if (frame) cancelAnimationFrame(frame);
			list.replaceChildren();
			nav.hidden = true;
			nav.removeAttribute('aria-hidden');
		};
	});
}
