import gsap from 'gsap';
import { MEDIA, motionAllowed } from './reduced.ts';

/**
 * The contribution grid pops in as a diagonal sweep across the weeks. The cells are in column-major
 * order (`grid-flow-col`, 7 rows), so index `i` is week `floor(i / 7)` and weekday `i % 7`.
 * GSAP's `stagger.grid` assumes row-major order, so the delay is computed by hand.
 */
export function initGithubWave(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		const grid = document.querySelector<HTMLElement>('[data-github-grid]');
		if (!grid) return;

		// A function value is called once per target with its index, so each cell gets its own delay.
		gsap.from(grid.children, {
			opacity: 0,
			scale: 0.2,
			duration: 0.5,
			ease: 'power2.out',
			delay: (i) => (Math.floor(i / 7) + (i % 7) * 0.5) * 0.02,
			scrollTrigger: { trigger: grid, start: 'top 85%', once: true },
		});
	});
}
