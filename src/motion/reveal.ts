import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { motionReduced } from './reduced.ts';

/**
 * Fades `[data-reveal]` elements in as they enter the viewport. Call inside a gsap.context so
 * teardown reverts the tweens. Skipped entirely under reduced motion, so content stays visible.
 */
export function initReveals(root: ParentNode = document): void {
	if (motionReduced()) return;
	for (const el of root.querySelectorAll<HTMLElement>('[data-reveal]')) {
		gsap.from(el, {
			opacity: 0,
			y: 24,
			duration: 0.8,
			ease: 'power2.out',
			scrollTrigger: { trigger: el, start: 'top 85%', once: true },
		});
	}
}
