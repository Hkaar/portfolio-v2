import gsap from 'gsap';
import { MEDIA, motionAllowed } from './reduced.ts';

/**
 * Card cover images wipe open from the bottom edge when they reach the viewport.
 * `clip-path: inset()` crops the element from each side; 100% on top hides it fully.
 */
export function initCoverReveal(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		for (const img of document.querySelectorAll<HTMLElement>('img[data-cover-reveal]')) {
			// `fromTo` because `from()` cannot tween from `none`. 0.5rem matches the `rounded-lg` radius on these images.
			gsap.fromTo(
				img,
				{ clipPath: 'inset(100% 0% 0% 0% round 0.5rem)' },
				{
					clipPath: 'inset(0% 0% 0% 0% round 0.5rem)',
					duration: 1.2,
					ease: 'power3.inOut',
					clearProps: 'clipPath',
					scrollTrigger: { trigger: img, start: 'top 88%', once: true },
				},
			);
		}
	});
}
