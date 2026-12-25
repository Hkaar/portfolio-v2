import { fadeGain } from '../lib/showreel.ts';

const CLOSE_FADE_MS = 400;
/** A timer, not requestAnimationFrame: a fade must also finish when the visitor leaves the tab. */
const TICK_MS = 16;

/** Fades the sound of an uploaded showreel. Safari on iOS ignores volume changes, so there it plays unfaded. */
function fadeSound(video: HTMLVideoElement, stopped: () => void) {
	/** The visitor's own volume. The fades scale it. */
	let level = video.volume;
	let written = level;
	/** Set when the visitor moves the slider during a fade: the rest of that fade is skipped. */
	let hold = false;
	let closing: { from: number; at: number } | null = null;

	const write = (volume: number) => {
		video.volume = volume;
		written = volume;
	};
	const changedElsewhere = () => Math.abs(video.volume - written) > 0.01;

	const stop = () => {
		clearInterval(timer);
		video.pause();
		video.removeAttribute('src');
		video.load();
		video.volume = level;
		stopped();
	};

	const tick = () => {
		if (closing) {
			const left = 1 - (performance.now() - closing.at) / CLOSE_FADE_MS;
			if (left <= 0) return stop();
			write(closing.from * left ** 2);
			if (changedElsewhere()) stop();
			return;
		}
		if (changedElsewhere()) {
			level = video.volume;
			written = level;
			hold = true;
		}
		const gain = fadeGain(video.currentTime, video.duration);
		if (gain === 1) hold = false;
		if (!hold) write(level * gain);
	};

	write(0);
	const timer = setInterval(tick, TICK_MS);

	return {
		stop,
		/** Fades out, then stops. A video that makes no sound stops at once. */
		close: () => {
			if (changedElsewhere()) level = video.volume;
			if (video.paused || video.muted) stop();
			else closing = { from: video.volume, at: performance.now() };
		},
	};
}

/**
 * Showreel dialog. Any `[data-showreel]` trigger opens the native `<dialog>`. The embed or video
 * source is set only on open, and cleared on close so playback stops and the opener regains focus.
 * The sound of an uploaded video fades in, and fades out at the end or on close.
 * The returned teardown aborts the listeners, so ClientRouter navigation removes them.
 */
export function initShowreel(): () => void {
	const controller = new AbortController();
	const { signal } = controller;
	let opener: HTMLElement | null = null;
	let sound: ReturnType<typeof fadeSound> | null = null;
	const dialogEl = () => document.querySelector<HTMLDialogElement>('[data-showreel-dialog]');

	const openShowreel = (trigger: HTMLElement) => {
		const dialog = dialogEl();
		if (!dialog || dialog.open) return;
		// Opened again while the last playback still fades out.
		sound?.stop();
		opener = trigger;
		const frame = dialog.querySelector<HTMLIFrameElement>('[data-showreel-frame]');
		const video = dialog.querySelector<HTMLVideoElement>('[data-showreel-video]');
		if (frame?.dataset.src) frame.src = frame.dataset.src;
		if (video?.dataset.src) {
			video.src = video.dataset.src;
			video.autoplay = true;
			sound = fadeSound(video, () => {
				sound = null;
			});
		}
		dialog.showModal();
	};

	const clearShowreel = (dialog: HTMLDialogElement) => {
		const frame = dialog.querySelector<HTMLIFrameElement>('[data-showreel-frame]');
		if (frame) frame.removeAttribute('src');
		sound?.close();
		opener?.focus();
		opener = null;
	};

	document.addEventListener(
		'click',
		(event) => {
			const target = event.target instanceof Element ? event.target : null;
			const trigger = target?.closest<HTMLElement>('[data-showreel]');
			if (trigger) {
				openShowreel(trigger);
				return;
			}
			const dialog = dialogEl();
			if (!dialog?.open) return;
			// A click on the <dialog> element itself lands on the backdrop, not on its content.
			if (event.target === dialog || target?.closest('[data-showreel-close]')) dialog.close();
		},
		{ signal },
	);

	document.addEventListener(
		'close',
		(event) => {
			const target = event.target;
			if (target instanceof HTMLDialogElement && target.matches('[data-showreel-dialog]')) {
				clearShowreel(target);
			}
		},
		{ capture: true, signal },
	);

	return () => {
		controller.abort();
		sound?.stop();
	};
}
