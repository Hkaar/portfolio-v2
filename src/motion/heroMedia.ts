import gsap from 'gsap';
import { MEDIA, motionAllowed } from './reduced.ts';

/**
 * Hero motion. The image eases from 1.08 to 1 as the hero scrolls away (scrubbed, so it follows
 * the scroll position). The video plays only while on screen with the tab visible, and never
 * when the visitor sends Save-Data. It is never autoplayed: `preload="none"` plus `play()` on
 * demand keeps bandwidth off until it is needed.
 */
export function initHeroMedia(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		const image = document.querySelector<HTMLElement>('[data-hero-image]');
		if (image) {
			gsap.fromTo(
				image,
				{ scale: 1.08 },
				{
					scale: 1,
					ease: 'none',
					scrollTrigger: { trigger: image, start: 'top top', end: 'bottom top', scrub: true },
				},
			);
		}

		const video = document.querySelector<HTMLVideoElement>('[data-hero-video]');
		// Network Information API: not in the DOM lib, so narrow at runtime.
		const connection: unknown = 'connection' in navigator ? navigator.connection : undefined;
		const saveData =
			typeof connection === 'object' &&
			connection !== null &&
			'saveData' in connection &&
			connection.saveData === true;
		if (video && !saveData) return playWhileVisible(video);
	});
}

function playWhileVisible(video: HTMLVideoElement): () => void {
	let onScreen = false;
	const sync = () => {
		if (onScreen && !document.hidden) {
			// play() rejects if the element is paused mid-load; the poster stays visible either way.
			video.play().catch(() => {});
		} else {
			video.pause();
		}
	};

	const io = new IntersectionObserver(([entry]) => {
		onScreen = entry?.isIntersecting ?? false;
		sync();
	});
	io.observe(video);
	document.addEventListener('visibilitychange', sync);

	// Drop the video only when every source has failed; the poster beneath then shows alone.
	const sources = [...video.querySelectorAll('source')];
	let failed = 0;
	for (const source of sources) {
		source.addEventListener('error', () => {
			failed += 1;
			if (failed === sources.length) video.remove();
		});
	}

	return () => {
		io.disconnect();
		document.removeEventListener('visibilitychange', sync);
		video.pause();
	};
}
