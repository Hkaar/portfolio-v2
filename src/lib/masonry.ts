/** Height of one implicit grid row. Small enough that rounding is invisible, large enough that a long
 * list stays under Firefox's 10,000 grid line limit. Must match `grid-auto-rows` in global.css. */
const ROW = 4;

/**
 * Masonry for a CSS grid. Each child spans as many small rows as its own height (plus the gap), so grid
 * auto-placement puts the next card in the shortest column and keeps the DOM order. Returns the cleanup.
 */
export function masonry(list: HTMLElement): () => void {
	// Set first: the CSS stops stretching the children, so the heights read below are their own.
	list.dataset.masonryOn = '';

	const layout = () => {
		const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
		for (const item of list.children as HTMLCollectionOf<HTMLElement>) {
			// offsetHeight ignores transforms, so a running reveal does not change the result.
			item.style.gridRowEnd = `span ${Math.ceil((item.offsetHeight + gap) / ROW)}`;
		}
	};

	// Covers width changes, late fonts, the text size preference and a hidden list being shown.
	const resize = new ResizeObserver(layout);
	for (const item of list.children) resize.observe(item);

	// Blog search and the project filter add and remove cards.
	const children = new MutationObserver((records) => {
		for (const record of records) {
			for (const node of record.removedNodes) {
				if (node instanceof Element) resize.unobserve(node);
			}
			for (const node of record.addedNodes) {
				if (node instanceof Element) resize.observe(node);
			}
		}
		layout();
	});
	children.observe(list, { childList: true });

	layout();

	return () => {
		resize.disconnect();
		children.disconnect();
		delete list.dataset.masonryOn;
		for (const item of list.children as HTMLCollectionOf<HTMLElement>) item.style.gridRowEnd = '';
	};
}

/** Runs masonry on every `[data-masonry]` grid of the page. Returns one cleanup for all of them. */
export function initMasonry(): () => void {
	const cleanups = [...document.querySelectorAll<HTMLElement>('[data-masonry]')].map(masonry);
	return () => {
		for (const cleanup of cleanups) cleanup();
	};
}
