import gsap from 'gsap';
import { MEDIA, motionAllowed } from './reduced.ts';

/**
 * The contact panel grows from a small, very round card to full size as it scrolls into view.
 * `from()` ends at the panel's own scale (1) and radius; `scrub` ties progress to the scroll position.
 */
export function initCtaScale(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		const panel = document.querySelector<HTMLElement>('[data-cta-scale]');
		if (!panel) return;

		gsap.from(panel, {
			scale: 0.88,
			borderRadius: '8rem',
			ease: 'none',
			scrollTrigger: { trigger: panel, start: 'top bottom', end: 'top 35%', scrub: true },
		});
	});
}
