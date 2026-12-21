import gsap from 'gsap';
import { MEDIA, motionAllowed } from './reduced.ts';

/**
 * The two halves of the hero name drift down at different speeds while the hero scrolls away.
 * Vertical only: a horizontal drift would push the right half past the viewport edge and add a scrollbar.
 */
export function initHeroDrift(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		// Direct child spans stay valid before and after the heroIntro letter split.
		const spans = document.querySelectorAll<HTMLElement>('[data-hero-intro="title"] > span');
		const hero = document.querySelector<HTMLElement>('[data-section="heroSection"]');
		if (!hero || spans.length === 0) return;

		// `scrub: true` ties the tween's progress to the scroll position (see projectStack.ts).
		const drift = (el: Element, y: number) =>
			gsap.to(el, {
				y,
				ease: 'none',
				scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
			});
		drift(spans[0]!, 40);
		if (spans[1]) drift(spans[1], 110);
	});
}
