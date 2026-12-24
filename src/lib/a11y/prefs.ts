/**
 * Accessibility preferences. Each one is a `data-a11y-<key>="<value>"` attribute on `<html>`,
 * saved as JSON under `A11Y_STORAGE_KEY`. The boot script in BaseLayout restores them before first paint.
 */
export const A11Y_OPTIONS = {
	text: ['1', '2'],
	contrast: ['on'],
	/** `full` turns motion on when the OS or the CMS asks for less. No value: they decide. */
	motion: ['reduced', 'full'],
	effects: ['off'],
	quality: ['high', 'medium', 'low'],
	links: ['on'],
	spacing: ['on'],
	font: ['dyslexic'],
} as const;

export type A11yKey = keyof typeof A11Y_OPTIONS;
export type A11yPrefs = Partial<Record<A11yKey, string>>;

export const A11Y_STORAGE_KEY = 'a11y';

/** Parses the stored JSON and keeps only known keys with allowed values; anything else is dropped. */
export function parseA11yPrefs(raw: string | null): A11yPrefs {
	if (!raw) return {};
	let data: unknown;
	try {
		data = JSON.parse(raw);
	} catch {
		return {};
	}
	if (typeof data !== 'object' || data === null) return {};
	const prefs: A11yPrefs = {};
	for (const key of Object.keys(A11Y_OPTIONS) as A11yKey[]) {
		const value = (data as Record<string, unknown>)[key];
		if (typeof value === 'string' && (A11Y_OPTIONS[key] as readonly string[]).includes(value)) {
			prefs[key] = value;
		}
	}
	return prefs;
}
