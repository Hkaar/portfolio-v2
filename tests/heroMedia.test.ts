import { describe, expect, it } from 'vitest';
import { mapHeroMedia, type HeroMediaRaw } from '../src/lib/sanity/heroMedia.ts';
import type { ImageSource } from '../src/lib/sanity/image.ts';

const photo: ImageSource = { asset: { _ref: 'image-poster-1920x1080-jpg' } };
const alt = { en: 'Studio shot', id: 'Foto studio' };

function run(raw: HeroMediaRaw, locale: 'en' | 'id' = 'en') {
	const warnings: string[] = [];
	const media = mapHeroMedia(raw, locale, (message) => warnings.push(message));
	return { media, warnings };
}

describe('mapHeroMedia', () => {
	it('uses the video with its poster when sources exist', () => {
		const { media, warnings } = run({
			type: 'video',
			overlay: 'strong',
			image: null,
			imageLight: null,
			video: {
				mp4: 'https://cdn/hero.mp4',
				webm: 'https://cdn/hero.webm',
				poster: { alt, image: photo },
			},
		});
		expect(media).toEqual({
			kind: 'video',
			overlay: 'strong',
			mp4: 'https://cdn/hero.mp4',
			webm: 'https://cdn/hero.webm',
			poster: { alt: 'Studio shot', image: photo },
		});
		expect(warnings).toEqual([]);
	});

	it('falls back to the poster image, with a warning, when the video files are missing', () => {
		const { media, warnings } = run(
			{
				type: 'video',
				overlay: null,
				image: null,
				imageLight: null,
				video: { mp4: null, webm: null, poster: { alt, image: photo } },
			},
			'id',
		);
		expect(media).toEqual({
			kind: 'image',
			overlay: 'light',
			alt: 'Foto studio',
			dark: photo,
			light: null,
		});
		expect(warnings).toHaveLength(1);
		expect(warnings[0]).toContain('video files are missing');
	});

	it('uses the placeholder, with a warning, when a video has neither files nor a poster', () => {
		const { media, warnings } = run({
			type: 'video',
			overlay: 'none',
			image: null,
			imageLight: null,
			video: { mp4: null, webm: null, poster: null },
		});
		expect(media).toEqual({ kind: 'placeholder', overlay: 'none' });
		expect(warnings).toEqual([
			'[hero] media type "video" selected but asset missing — using placeholder',
		]);
	});

	it('keeps an image with its light variant and warns only when the image is missing', () => {
		const light: ImageSource = { asset: { _ref: 'image-light-jpg' } };
		expect(
			run({
				type: 'image',
				overlay: 'light',
				image: { alt, image: photo },
				imageLight: light,
				video: null,
			}).media,
		).toEqual({ kind: 'image', overlay: 'light', alt: 'Studio shot', dark: photo, light });

		const missing = run({
			type: 'image',
			overlay: 'light',
			image: { alt, image: null },
			imageLight: null,
			video: null,
		});
		expect(missing.media).toEqual({ kind: 'placeholder', overlay: 'light' });
		expect(missing.warnings).toHaveLength(1);
	});

	it('renders the placeholder silently for the placeholder type and for missing data', () => {
		expect(
			run({ type: 'placeholder', overlay: 'light', image: null, imageLight: null, video: null })
				.warnings,
		).toEqual([]);
		expect(run(null).media).toEqual({ kind: 'placeholder', overlay: 'light' });
	});
});
