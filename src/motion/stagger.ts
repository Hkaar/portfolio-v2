import gsap from 'gsap';
import { MEDIA, motionAllowed } from './reduced.ts';

// `data-stagger="<variant>"` animates an element's direct children one after another.
const VARIANTS = {
	pop: { opacity: 0, scale: 0.7, y: 16, duration: 0.6, ease: 'back.out(1.7)', stagger: 0.04 },
	slide: { opacity: 0, x: -48, duration: 1, ease: 'power3.out', stagger: 0.12 },
	rise: { opacity: 0, y: 56, duration: 1, ease: 'power3.out', stagger: 0.12 },
} as const;

/**
 * Staggered entrances inside sections, plus `data-grow` bars that scale in from the left.
 * `stagger` offsets each child's start time by that many seconds.
 */
export function initStagger(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		for (const el of document.querySelectorAll<HTMLElement>('[data-stagger]')) {
			const vars = VARIANTS[el.dataset.stagger as keyof typeof VARIANTS];
			if (!vars) continue;
			gsap.from(el.children, {
				...vars,
				scrollTrigger: { trigger: el, start: 'top 85%', once: true },
			});
		}

		for (const el of document.querySelectorAll<HTMLElement>('[data-grow]')) {
			gsap.from(el, {
				scaleX: 0,
				transformOrigin: 'left center',
				duration: 1.2,
				ease: 'power3.out',
				scrollTrigger: { trigger: el, start: 'top 90%', once: true },
			});
		}
	});
}
