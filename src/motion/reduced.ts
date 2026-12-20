/** True when the visitor asked for less motion, either via the OS or the site's CMS setting. */
export function motionReduced(): boolean {
	return (
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
		document.documentElement.dataset.motion === 'reduced'
	);
}
