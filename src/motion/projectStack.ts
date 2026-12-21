import gsap from 'gsap';
import { MEDIA, motionAllowed } from './reduced.ts';

/**
 * Stacked project cards. The sticky pin is CSS (`global.css`, gated on motion), so it works without
 * JS. This module adds a scrubbed scale and dim on each card as the next card slides over it. It
 * runs only on desktop with full motion, since the effect is tied to scroll position.
 */
export function initProjectStack(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full, desktop: MEDIA.desktop }, (c) => {
		if (!c.conditions?.full || !c.conditions?.desktop || !motionAllowed()) return;

		const cards = document.querySelectorAll<HTMLElement>('[data-stack] > li');
		for (let i = 0; i < cards.length - 1; i += 1) {
			const card = cards[i];
			const next = cards[i + 1];
			if (!card || !next) continue;
			gsap.to(card, {
				scale: 0.94,
				opacity: 0.6,
				ease: 'none',
				// End once the next card has reached its pin: floating header (4.75rem) + 1rem gap.
				scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top+=92', scrub: true },
			});
		}
	});
}
