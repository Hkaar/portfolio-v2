const SELECTOR = 'img[data-load]';

/**
 * Marks `img[data-load]` with `data-loaded` once the browser has the image (or failed). CSS shows a shimmer
 * until then. `data-loaded=""` means it arrived while the page was open (CSS plays a short settle);
 * `data-loaded="ready"` means it was already there when this ran (no animation).
 * One capturing listener on `document` covers images added later (the project filter re-renders its cards).
 */
export function initImageLoad(): () => void {
	const controller = new AbortController();
	const mark = (img: HTMLImageElement, value: string) => {
		if (!img.hasAttribute('data-loaded')) img.setAttribute('data-loaded', value);
	};
	const onDone = (event: Event) => {
		const target = event.target;
		if (target instanceof HTMLImageElement && target.matches(SELECTOR)) mark(target, '');
	};
	// Listeners first, then the scan, so an image finishing in between is not missed.
	document.addEventListener('load', onDone, { capture: true, signal: controller.signal });
	document.addEventListener('error', onDone, { capture: true, signal: controller.signal });
	for (const img of document.querySelectorAll<HTMLImageElement>(SELECTOR)) {
		if (img.complete) mark(img, 'ready');
	}
	return () => controller.abort();
}
