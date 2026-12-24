import {
	createFrameWatch,
	isQuality,
	lowerQuality,
	startQuality,
	type Quality,
} from '../lib/quality.ts';

/** Upper limit for the canvas scale per level. `high` leaves the limit to each effect. */
const DPR_LIMIT: Record<Quality, number> = { high: Infinity, medium: 1.5, low: 1 };

const root = document.documentElement;

// `?quality=<level>` holds one level, for previews and tests, until the visitor picks one.
const param = new URLSearchParams(window.location.search).get('quality');
let preview = isQuality(param) ? param : null;
const memory =
	'deviceMemory' in navigator && typeof navigator.deviceMemory === 'number'
		? navigator.deviceMemory
		: undefined;

/** The level from the URL or the accessibility panel. Null means automatic. */
function pinned(): Quality | null {
	const choice = root.dataset.a11yQuality;
	return preview ?? (isQuality(choice) ? choice : null);
}

// Module state, so the level survives client-side navigation. A reload measures again.
let measured = startQuality(navigator.hardwareConcurrency, memory);
let current = pinned() ?? measured;
// CSS reads the level too (PlaceholderAurora.astro). The boot script in BaseLayout carries it over navigations.
root.dataset.quality = current;
const isSlow = createFrameWatch();
const listeners = new Set<() => void>();

export function quality(): Quality {
	return current;
}

/** Device pixel ratio, limited by the level and by `max`. */
export function canvasDpr(max = Infinity): number {
	return Math.min(window.devicePixelRatio || 1, max, DPR_LIMIT[current]);
}

/** Runs `listener` when the level changes. Returns the unsubscribe function. */
export function onQualityChange(listener: () => void): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

function update(): void {
	const next = pinned() ?? measured;
	if (next === current) return;
	current = next;
	root.dataset.quality = current;
	for (const listener of listeners) listener();
}

document.addEventListener('a11y:quality-change', () => {
	preview = null;
	update();
});

/**
 * Canvas loops report the time between two frames here. A low frame rate drops the level by one.
 * It never goes back up: that would make the dots switch between two sizes on a borderline device.
 * A level that the visitor picked does not change.
 */
export function reportFrame(ms: number): void {
	if (pinned() || measured === 'low' || !isSlow(ms)) return;
	measured = lowerQuality(measured);
	update();
}
