import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { initHeroMedia } from './heroMedia.ts';
import { initLenis } from './lenis.ts';
import { initMouseTrail } from './mouseTrail.ts';
import { initProjectStack } from './projectStack.ts';
import { initReveals } from './reveal.ts';
import { initShowreel } from './showreel.ts';

gsap.registerPlugin(ScrollTrigger);

/** The matchMedia scope each motion module attaches its effects to. */
export type MotionMatchMedia = gsap.MatchMedia;

declare global {
	interface Window {
		__motionStats?: () => { triggers: number; canvases: number };
	}
}

// Debug hook for the motion e2e checks: confirms teardown leaves no ScrollTriggers or trail canvases.
if (new URLSearchParams(location.search).has('motion-debug')) {
	window.__motionStats = () => ({
		triggers: ScrollTrigger.getAll().length,
		canvases: document.querySelectorAll('canvas[data-trail]').length,
	});
}

let session: { mm: gsap.MatchMedia; stopShowreel: () => void } | null = null;

// Listeners are registered once per page load; Astro's ClientRouter fires these per navigation.
// Each page gets a fresh matchMedia. Reverting it and the showreel teardown on swap cleans up every effect.
document.addEventListener('astro:page-load', () => {
	const mm = gsap.matchMedia();
	session = { mm, stopShowreel: initShowreel() };
	initLenis(mm);
	initReveals(mm);
	initHeroMedia(mm);
	initMouseTrail(mm);
	initProjectStack(mm);
});

document.addEventListener('astro:before-swap', () => {
	session?.mm.revert();
	session?.stopShowreel();
	session = null;
});
