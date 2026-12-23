import gsap from 'gsap';
import { effectsAllowed, MEDIA } from './reduced.ts';
import { splitWords } from './reveal.ts';
import type { MotionMatchMedia } from './index.ts';

/**
 * Lights up the words of `[data-text-fill]` one after another while the reader scrolls past.
 * `scrub` ties the tween's progress to the scroll position, and `stagger` offsets each word's start.
 */
export function initTextFill(mm: MotionMatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !effectsAllowed()) return;
		const originals: [HTMLElement, string][] = [];
		for (const el of document.querySelectorAll<HTMLElement>('[data-text-fill]')) {
			originals.push([el, el.innerHTML]);
			gsap.fromTo(
				splitWords(el),
				{ opacity: 0.2 },
				{
					opacity: 1,
					ease: 'none',
					stagger: 0.1,
					scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 45%', scrub: true },
				},
			);
		}
		// matchMedia reverts the tweens; the word spans are ours to remove, or a restart finds no text.
		return () => {
			for (const [el, html] of originals) el.innerHTML = html;
		};
	});
}
