import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { startLenis } from './lenis.ts';
import { initReveals } from './reveal.ts';

gsap.registerPlugin(ScrollTrigger);

let ctx: gsap.Context | undefined;
let stopLenis: (() => void) | null = null;

// Listeners are registered once per page load; Astro's ClientRouter fires these per navigation.
document.addEventListener('astro:page-load', () => {
	stopLenis = startLenis();
	ctx = gsap.context(() => initReveals(document));
});

document.addEventListener('astro:before-swap', () => {
	ctx?.revert();
	stopLenis?.();
	ctx = undefined;
	stopLenis = null;
});
