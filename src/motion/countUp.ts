import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { MEDIA, motionAllowed } from './reduced.ts';

/**
 * Counts `[data-count]` numbers up from 0 when they reach the viewport. Values such as `3x`, `98%`,
 * `$12k+` or `1,5` animate. Years, thousands separators (`1.500`) and ratios (`4.8/5`) do not match
 * and stay static. Teardown restores the real text, so reduced motion always shows the true value.
 */
export function initCountUp(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		const restores: (() => void)[] = [];
		for (const el of document.querySelectorAll<HTMLElement>('[data-count]')) {
			const final = el.textContent ?? '';
			const match = final.trim().match(/^([^\d]*)(\d+(?:[.,]\d{1,2})?)(\D*)$/);
			if (!match) continue;

			const [, prefix = '', number = '', suffix = ''] = match;
			const separator = number.includes(',') ? ',' : '.';
			const decimals = number.split(/[.,]/)[1]?.length ?? 0;
			const target = parseFloat(number.replace(',', '.'));
			const write = (v: number) => {
				el.textContent = prefix + v.toFixed(decimals).replace('.', separator) + suffix;
			};

			// Start at 0 right away, so the final number never flashes before the section enters.
			write(0);
			restores.push(() => {
				el.textContent = final;
			});

			// Tweening a plain object: GSAP can animate any numeric property, `onUpdate` writes it to the DOM.
			const state = { v: 0 };
			ScrollTrigger.create({
				trigger: el,
				start: 'top 85%',
				once: true,
				onEnter: () =>
					gsap.to(state, {
						v: target,
						duration: 1.6,
						ease: 'power2.out',
						onUpdate: () => write(state.v),
						onComplete: () => {
							el.textContent = final;
						},
					}),
			});
		}

		return () => {
			for (const restore of restores) restore();
		};
	});
}
