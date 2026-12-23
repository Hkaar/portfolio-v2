import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { MEDIA, motionAllowed } from './reduced.ts';

/**
 * Splits a heading's text nodes into inline-block word spans so it can stagger word by word.
 * Whitespace stays as text, so the accessible text is unchanged.
 */
export function splitWords(el: HTMLElement): HTMLElement[] {
	const words: HTMLElement[] = [];
	for (const node of [...el.childNodes]) {
		if (node.nodeType !== Node.TEXT_NODE) continue;
		const fragment = document.createDocumentFragment();
		for (const part of (node.textContent ?? '').split(/(\s+)/)) {
			if (!part) continue;
			if (/^\s+$/.test(part)) {
				fragment.append(part);
				continue;
			}
			const span = document.createElement('span');
			span.className = 'inline-block';
			span.textContent = part;
			words.push(span);
			fragment.append(span);
		}
		node.replaceWith(fragment);
	}
	return words;
}

/**
 * Fades `[data-reveal]` blocks in as they reach the viewport. GSAP's `from()` writes the hidden
 * start state, so content stays visible without JS and under reduced motion (no tweens are made).
 * `ScrollTrigger.batch` groups blocks that enter together into one staggered tween.
 * `data-reveal="children"` fades each child on its own, not the element.
 */
export function initReveals(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		const blocks = document.querySelectorAll<HTMLElement>(
			'[data-reveal]:not([data-reveal="words"]):not([data-reveal="children"]):not([data-section="heroSection"]), [data-reveal="children"] > *',
		);
		ScrollTrigger.batch(blocks, {
			start: 'top 85%',
			once: true,
			onEnter: (batch) =>
				gsap.from(batch, { opacity: 0, y: 40, duration: 1, ease: 'power2.out', stagger: 0.08 }),
		});

		for (const heading of document.querySelectorAll<HTMLElement>('[data-reveal="words"]')) {
			gsap.from(splitWords(heading), {
				opacity: 0,
				yPercent: 100,
				duration: 0.8,
				ease: 'power2.out',
				stagger: 0.04,
				scrollTrigger: { trigger: heading, start: 'top 85%', once: true },
			});
		}
	});
}
