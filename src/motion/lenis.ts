import Lenis from 'lenis';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { MEDIA, motionAllowed } from './reduced.ts';

/**
 * Smooth scroll on GSAP's ticker: one frame clock drives both Lenis and ScrollTrigger, so scrubbed
 * animations stay in step with the eased scroll position. Skipped under reduced motion.
 */
export function initLenis(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		const lenis = new Lenis({ autoRaf: false });
		const tick = (time: number) => lenis.raf(time * 1000);
		gsap.ticker.add(tick);
		gsap.ticker.lagSmoothing(0);
		lenis.on('scroll', () => ScrollTrigger.update());
		return () => {
			gsap.ticker.remove(tick);
			gsap.ticker.lagSmoothing(500, 33);
			lenis.destroy();
		};
	});
}
