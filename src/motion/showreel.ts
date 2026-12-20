
/**
 * Showreel dialog. Any `[data-showreel]` trigger opens the native `<dialog>`. The embed or video
 * source is set only on open, and cleared on close so playback stops and the opener regains focus.
 * The returned teardown aborts the listeners, so ClientRouter navigation removes them.
 */
export function initShowreel(): () => void {
	const controller = new AbortController();
	const { signal } = controller;
	let opener: HTMLElement | null = null;
	const dialogEl = () => document.querySelector<HTMLDialogElement>('[data-showreel-dialog]');

	const openShowreel = (trigger: HTMLElement) => {
		const dialog = dialogEl();
		if (!dialog || dialog.open) return;
		opener = trigger;
		const frame = dialog.querySelector<HTMLIFrameElement>('[data-showreel-frame]');
		const video = dialog.querySelector<HTMLVideoElement>('[data-showreel-video]');
		if (frame?.dataset.src) frame.src = frame.dataset.src;
		if (video?.dataset.src) {
			video.src = video.dataset.src;
			video.autoplay = true;
		}
		dialog.showModal();
	};

	const clearShowreel = (dialog: HTMLDialogElement) => {
		const frame = dialog.querySelector<HTMLIFrameElement>('[data-showreel-frame]');
		const video = dialog.querySelector<HTMLVideoElement>('[data-showreel-video]');
		if (frame) frame.removeAttribute('src');
		if (video) {
			video.pause();
			video.removeAttribute('src');
			video.load();
		}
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

	return () => controller.abort();
}
