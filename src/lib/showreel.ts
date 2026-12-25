export type Showreel =
	{ provider: 'youtube' | 'vimeo'; id: string } | { provider: 'file'; url: string };

const YOUTUBE_ID = /^[\w-]{6,20}$/;
const VIMEO_ID = /^\d{5,12}$/;

/**
 * Turns a showreel URL from the CMS into an embed target. Unknown hosts return null, so the
 * hero shows no showreel button rather than embedding an arbitrary page.
 */
export function parseShowreel(
	raw: string | null | undefined,
): Extract<Showreel, { id: string }> | null {
	if (!raw) return null;
	let url: URL;
	try {
		url = new URL(raw.trim());
	} catch {
		return null;
	}
	const host = url.hostname.replace(/^www\./, '');
	if (host === 'youtu.be') {
		const id = url.pathname.slice(1);
		return YOUTUBE_ID.test(id) ? { provider: 'youtube', id } : null;
	}
	if (host === 'youtube.com' || host === 'm.youtube.com') {
		const id = url.searchParams.get('v') ?? url.pathname.match(/^\/embed\/([^/]+)/)?.[1] ?? '';
		return YOUTUBE_ID.test(id) ? { provider: 'youtube', id } : null;
	}
	if (host === 'vimeo.com' || host === 'player.vimeo.com') {
		const id = url.pathname.match(/\/(?:video\/)?(\d+)(?:\/|$)/)?.[1] ?? '';
		return VIMEO_ID.test(id) ? { provider: 'vimeo', id } : null;
	}
	return null;
}

const FADE_IN = 1;
const FADE_OUT = 1.5;

/**
 * Volume share (0 to 1) at a playback position in seconds: up from silence at the start, down to it at the
 * end. Squared, because equal steps in volume sound uneven. The duration is NaN until the metadata loads.
 */
export function fadeGain(time: number, duration: number): number {
	const left = Number.isNaN(duration) ? Infinity : duration - time;
	return Math.max(0, Math.min(1, time / FADE_IN, left / FADE_OUT)) ** 2;
}

/** Embed URL for an iframe, with autoplay on. Matches the hosts in the M8 plan. */
export function embedSrc(show: Extract<Showreel, { id: string }>): string {
	if (show.provider === 'youtube') {
		return `https://www.youtube-nocookie.com/embed/${show.id}?autoplay=1&rel=0`;
	}
	return `https://player.vimeo.com/video/${show.id}?autoplay=1`;
}
