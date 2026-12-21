const THRESHOLD = 24; // px scrolled before the bar floats

/**
 * Sets `data-floating` on the header once the page is scrolled past THRESHOLD. CSS does the visual
 * change (and its transition, which honours reduced motion). This is state, not animation, so the
 * always-true query runs it for every visitor. Lenis scrolls the real window, so `scroll` fires.
 */
export function initHeaderFloat(mm: gsap.MatchMedia): void {
	mm.add('(min-width: 0px)', () => {
		const header = document.querySelector<HTMLElement>('[data-header]');
		if (!header) return;
		const update = () => header.toggleAttribute('data-floating', window.scrollY > THRESHOLD);
		update(); // correct on load when the browser restores a scrolled position
		window.addEventListener('scroll', update, { passive: true });
		return () => {
			window.removeEventListener('scroll', update);
			header.removeAttribute('data-floating');
		};
	});
}
