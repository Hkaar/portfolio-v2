/**
 * Marks `<html>` with `data-navigating` while a ClientRouter navigation is loading. The bar itself is
 * CSS (`[data-nav-progress]` in global.css): it starts after a 150ms delay, so fast navigations show nothing.
 * Swapping the document replaces the `<html>` attributes, which clears the flag; the extra listeners are
 * for a restored bfcache page.
 */
export function initNavProgress(): void {
	const root = document.documentElement;
	const clear = () => delete root.dataset.navigating;
	document.addEventListener('astro:before-preparation', (event) => {
		const { to } = event as Event & { to: URL };
		// A hash-only change on the same page loads nothing.
		if (to.pathname === location.pathname && to.search === location.search) return;
		root.dataset.navigating = 'true';
	});
	document.addEventListener('astro:after-swap', clear);
	document.addEventListener('astro:page-load', clear);
	window.addEventListener('pageshow', clear);
}
