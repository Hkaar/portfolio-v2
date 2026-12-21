import { MEDIA, motionAllowed } from './reduced.ts';

const AUTOPLAY_MS = 6000;

/**
 * Carousels (`[data-carousel]`). The track is a native scroll-snap container, so scrolling,
 * swiping and keyboard scrolling work without JS. This module adds prev/next buttons, a counter and
 * autoplay. Manual navigation works under reduced motion; only smooth scrolling and autoplay are gated.
 * The returned teardown aborts the listeners and clears the timers, so ClientRouter navigation leaks nothing.
 */
export function initCarousels(): () => void {
	const controller = new AbortController();
	const { signal } = controller;
	const cleanups: (() => void)[] = [];

	for (const root of document.querySelectorAll<HTMLElement>('[data-carousel]')) {
		const track = root.querySelector<HTMLElement>('[data-carousel-track]');
		const prev = root.querySelector<HTMLButtonElement>('[data-carousel-prev]');
		const next = root.querySelector<HTMLButtonElement>('[data-carousel-next]');
		const count = root.querySelector<HTMLElement>('[data-carousel-count]');
		const toggle = root.querySelector<HTMLButtonElement>('[data-carousel-toggle]');
		const controls = root.querySelector<HTMLElement>('[data-carousel-controls]');
		if (!track || !prev || !next || !count || !toggle || !controls) continue;
		const slides = [...track.children] as HTMLElement[];
		if (slides.length < 2) continue;

		controls.hidden = false;
		let index = 0;
		let playing = false;
		let hovered = false;
		let focused = false;

		const canAutoplay = matchMedia(MEDIA.full).matches && motionAllowed();
		const smooth = canAutoplay;

		const renderToggle = () => {
			toggle.setAttribute(
				'aria-label',
				(playing ? toggle.dataset.labelPause : toggle.dataset.labelPlay) ?? '',
			);
			toggle.querySelector<HTMLElement>('[data-icon="pause"]')!.hidden = !playing;
			toggle.querySelector<HTMLElement>('[data-icon="play"]')!.hidden = playing;
			// APG: announce slide changes only when the user, not the timer, moves them.
			count.setAttribute('aria-live', playing ? 'off' : 'polite');
		};

		const go = (i: number) => {
			const target = (i + slides.length) % slides.length;
			track.scrollTo({ left: slides[target].offsetLeft, behavior: smooth ? 'smooth' : 'auto' });
		};

		const stop = () => {
			playing = false;
			renderToggle();
		};

		// The slide that is at least 60% visible is the current one.
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					index = slides.indexOf(entry.target as HTMLElement);
					count.textContent = `${index + 1} / ${slides.length}`;
				}
			},
			{ root: track, threshold: 0.6 },
		);
		for (const slide of slides) observer.observe(slide);
		cleanups.push(() => observer.disconnect());

		prev.addEventListener(
			'click',
			() => {
				stop();
				go(index - 1);
			},
			{ signal },
		);
		next.addEventListener(
			'click',
			() => {
				stop();
				go(index + 1);
			},
			{ signal },
		);
		track.addEventListener(
			'keydown',
			(event) => {
				if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
				event.preventDefault();
				stop();
				go(index + (event.key === 'ArrowRight' ? 1 : -1));
			},
			{ signal },
		);

		root.addEventListener('pointerenter', () => (hovered = true), { signal });
		root.addEventListener('pointerleave', () => (hovered = false), { signal });
		root.addEventListener('focusin', () => (focused = true), { signal });
		root.addEventListener('focusout', () => (focused = false), { signal });

		if (canAutoplay) {
			playing = true;
			const timer = setInterval(() => {
				if (playing && !hovered && !focused && document.visibilityState === 'visible') {
					go(index + 1);
				}
			}, AUTOPLAY_MS);
			cleanups.push(() => clearInterval(timer));
			toggle.addEventListener(
				'click',
				() => {
					playing = !playing;
					renderToggle();
				},
				{ signal },
			);
		} else {
			toggle.hidden = true;
		}
		renderToggle();
	}

	return () => {
		controller.abort();
		for (const cleanup of cleanups) cleanup();
	};
}
