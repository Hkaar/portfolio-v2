import gsap from 'gsap';
import { MEDIA, motionAllowed } from './reduced.ts';

/**
 * Divider lines (`.draw-line`) draw in from the left. The line is a pseudo-element that reads the
 * CSS variable `--line` (global.css), so the tween animates that variable from 0 to its resting value 1.
 */
export function initDrawLines(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		for (const el of document.querySelectorAll<HTMLElement>('.draw-line')) {
			// `fromTo()` names both ends. `--line` is not declared in CSS (only a `var()` fallback), so `from()`
			// would read an empty end value and tween 0 -> 0, leaving the line hidden.
			gsap.fromTo(
				el,
				{ '--line': 0 },
				{
					'--line': 1,
					duration: 1.2,
					ease: 'power3.out',
					scrollTrigger: { trigger: el, start: 'top 90%', once: true },
				},
			);
		}
	});
}
