import gsap from 'gsap';
import { MEDIA, motionAllowed } from './reduced.ts';

/**
 * Hero intro on load. The name's letters rise out of a mask, then the pills and buttons fade in.
 * CSS hides the title and the meta row under `html.js` (see global.css); this module reveals them.
 * The hero media is not touched: the hero image is the LCP element and must not start hidden.
 */
export function initHeroIntro(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		const title = document.querySelector<HTMLElement>('[data-hero-intro="title"]');
		const meta = document.querySelector<HTMLElement>('[data-hero-intro="meta"]');
		if (!title) return;

		// The heading keeps one accessible name while its letters become separate spans.
		const original = title.innerHTML;
		const label = title.textContent?.replace(/\s+/g, ' ').trim() ?? '';
		title.setAttribute('aria-label', label);

		const spans = [...title.querySelectorAll<HTMLElement>(':scope > span')];
		const chars: HTMLElement[] = [];
		for (const span of spans) {
			const text = span.textContent ?? '';
			span.textContent = '';
			// Each word gets a no-wrap wrapper and real spaces stay between words, so the title wraps exactly like the original markup.
			for (const part of text.split(/(\s+)/)) {
				if (!part) continue;
				if (/^\s+$/.test(part)) {
					span.append(' ');
					continue;
				}
				const word = document.createElement('span');
				word.className = 'inline-block whitespace-nowrap';
				for (const ch of part) {
					const charEl = document.createElement('span');
					charEl.className = 'inline-block';
					charEl.setAttribute('aria-hidden', 'true');
					charEl.textContent = ch;
					chars.push(charEl);
					word.append(charEl);
				}
				span.append(word);
			}
		}
		// The clip hides the letters while they sit below the baseline (a mask). Negative insets leave room for descenders.
		gsap.set(spans, { clipPath: 'inset(-0.1em -0.1em -0.2em -0.1em)' });

		// A timeline sequences tweens; the position argument says where each one starts.
		const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
		// autoAlpha = opacity + visibility. Inline `visibility: inherit` beats the CSS `hidden`.
		tl.set(title, { autoAlpha: 1 });
		tl.from(chars, { yPercent: 110, duration: 1.1, stagger: 0.05 }, 0);
		// '-=0.5' starts this tween 0.5 s before the previous one ends, so they overlap.
		if (meta) tl.from(meta, { autoAlpha: 0, y: 32, duration: 0.9 }, '-=0.5');
		// The mask must go away, or the scroll drift (heroDrift.ts) would clip the title.
		tl.add(() => {
			gsap.set(spans, { clearProps: 'clipPath' });
		});

		return () => {
			tl.kill();
			title.innerHTML = original;
			title.removeAttribute('aria-label');
			gsap.set([title, meta].filter(Boolean), { clearProps: 'visibility,opacity,transform' });
		};
	});
}
