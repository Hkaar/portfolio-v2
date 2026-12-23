/** Media queries shared by every motion module. A module runs only when its condition matches. */
export const MEDIA = {
	full: '(prefers-reduced-motion: no-preference)',
	fine: '(pointer: fine)',
	desktop: '(min-width: 1024px)',
} as const;

/** The CMS can force reduced motion on top of the OS setting (`data-motion` on `<html>`). */
export function motionAllowed(): boolean {
	return document.documentElement.dataset.motion !== 'reduced';
}

/** The dot effects and the bio word fill also have their own switch in the accessibility panel. */
export function effectsAllowed(): boolean {
	return motionAllowed() && document.documentElement.dataset.a11yEffects !== 'off';
}
