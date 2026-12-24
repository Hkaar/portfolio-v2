/** Media queries shared by every motion module. A module runs only when its condition matches. */
export const MEDIA = {
	/**
	 * The OS setting decides, unless the visitor turned motion on in the accessibility panel. Read at setup:
	 * the panel restarts the modules after a change.
	 */
	get full() {
		return document.documentElement.dataset.a11yMotion === 'full'
			? 'all'
			: '(prefers-reduced-motion: no-preference)';
	},
	fine: '(pointer: fine)',
	desktop: '(min-width: 1024px)',
} as const;

/** The CMS or the accessibility panel can ask for reduced motion too (`data-motion` on `<html>`). */
export function motionAllowed(): boolean {
	return document.documentElement.dataset.motion !== 'reduced';
}

/** True when motion runs now: the panel, the CMS and the OS together. */
export function motionRuns(): boolean {
	return motionAllowed() && matchMedia(MEDIA.full).matches;
}

/** The dot effects and the bio word fill also have their own switch in the accessibility panel. */
export function effectsAllowed(): boolean {
	return motionAllowed() && document.documentElement.dataset.a11yEffects !== 'off';
}
