import gsap from 'gsap';
import { MEDIA, motionAllowed } from './reduced.ts';

/** The contribution grid is uncovered by a diagonal wipe, from the oldest week to the newest. */
export function initGithubWave(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		const grid = document.querySelector<HTMLElement>('[data-github-grid]');
		if (!grid) return;

		// One clip-path tween on the grid. A tween per cell forces a page layout for each of the ~370 cells.
		// The slanted right edge keeps the diagonal sweep. `clearProps` removes the clip when it ends.
		gsap.fromTo(
			grid,
			{ clipPath: 'polygon(0% 0%, 0% 0%, -12% 100%, 0% 100%)' },
			{
				clipPath: 'polygon(0% 0%, 112% 0%, 100% 100%, 0% 100%)',
				duration: 1.6,
				ease: 'none',
				clearProps: 'clipPath',
				scrollTrigger: { trigger: grid, start: 'top 85%', once: true },
			},
		);
	});
}
