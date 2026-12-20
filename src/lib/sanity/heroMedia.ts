import { t, type Locale, type LocalizedField } from '../i18n/index.ts';
import type { ImageSource } from './image.ts';

export type HeroOverlay = 'none' | 'light' | 'strong';

export type HeroMediaRaw = {
	type: string | null;
	overlay: string | null;
	image: { alt: LocalizedField; image: ImageSource | null } | null;
	imageLight: ImageSource | null;
	video: {
		mp4: string | null;
		webm: string | null;
		poster: { alt: LocalizedField; image: ImageSource | null } | null;
	} | null;
} | null;

export type HeroMedia =
	| { kind: 'placeholder'; overlay: HeroOverlay }
	| {
			kind: 'image';
			overlay: HeroOverlay;
			alt: string | null;
			dark: ImageSource;
			light: ImageSource | null;
	  }
	| {
			kind: 'video';
			overlay: HeroOverlay;
			mp4: string | null;
			webm: string | null;
			poster: { alt: string | null; image: ImageSource } | null;
	  };

type Warn = (message: string) => void;

/**
 * Picks what the hero renders. The fallback chain is video → poster → placeholder: a video
 * without files falls back to its poster image, and anything without an asset falls back to the
 * built-in placeholder. Each fallback logs once at build time so a missing asset is visible.
 */
export function mapHeroMedia(
	raw: HeroMediaRaw,
	locale: Locale,
	warn: Warn = (message) => console.warn(message),
): HeroMedia {
	const overlay: HeroOverlay =
		raw?.overlay === 'none' || raw?.overlay === 'strong' ? raw.overlay : 'light';
	const type = raw?.type ?? 'placeholder';

	if (type === 'video' && raw?.video) {
		const { mp4, webm, poster } = raw.video;
		const posterImage = poster?.image ?? null;
		const posterAlt = posterImage ? t(poster?.alt ?? null, locale).trim() || null : null;
		if (mp4 || webm) {
			return {
				kind: 'video',
				overlay,
				mp4,
				webm,
				poster: posterImage ? { alt: posterAlt, image: posterImage } : null,
			};
		}
		if (posterImage) {
			warn('[hero] media type "video" selected but video files are missing — using poster image');
			return { kind: 'image', overlay, alt: posterAlt, dark: posterImage, light: null };
		}
		warn('[hero] media type "video" selected but asset missing — using placeholder');
		return { kind: 'placeholder', overlay };
	}

	if (type === 'image') {
		const dark = raw?.image?.image ?? null;
		if (dark) {
			return {
				kind: 'image',
				overlay,
				alt: t(raw?.image?.alt ?? null, locale).trim() || null,
				dark,
				light: raw?.imageLight ?? null,
			};
		}
		warn('[hero] media type "image" selected but asset missing — using placeholder');
		return { kind: 'placeholder', overlay };
	}

	if (type !== 'placeholder') {
		warn(`[hero] media type "${type}" selected but asset missing — using placeholder`);
	}
	return { kind: 'placeholder', overlay };
}
