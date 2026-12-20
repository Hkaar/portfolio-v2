import Lenis from 'lenis';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { motionReduced } from './reduced.ts';

/** Starts smooth scrolling driven by GSAP's ticker. Returns a teardown, or null when motion is reduced. */
export function startLenis(): (() => void) | null {
	if (motionReduced()) return null;
	const lenis = new Lenis({ autoRaf: false });
	const tick = (time: number) => lenis.raf(time * 1000);
	gsap.ticker.add(tick);
	gsap.ticker.lagSmoothing(0);
	lenis.on('scroll', () => ScrollTrigger.update());
	return () => {
		gsap.ticker.remove(tick);
		lenis.destroy();
	};
}
