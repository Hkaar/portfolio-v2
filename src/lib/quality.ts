/** Rules for the canvas quality level (no DOM), so they can be unit tested. */

export const QUALITIES = ['low', 'medium', 'high'] as const;
export type Quality = (typeof QUALITIES)[number];

export function isQuality(value: unknown): value is Quality {
	return QUALITIES.some((quality) => quality === value);
}

/**
 * First guess from what the browser tells about the device. The figures are rough (`memory` is
 * Chromium only, privacy modes report 2 cores), so the guess never starts at the lowest level.
 */
export function startQuality(cores: number, memory?: number): Quality {
	return cores <= 2 || (memory !== undefined && memory <= 4) ? 'medium' : 'high';
}

export function lowerQuality(quality: Quality): Quality {
	return quality === 'high' ? 'medium' : 'low';
}

/** A median frame longer than this (under 40 fps) is slow. */
const SLOW_FRAME_MS = 25;
const WINDOW_MS = 1000;
/** One slow window can be page load work, so two in a row must be slow. */
const SLOW_WINDOWS = 2;

/** Takes frame times and returns true when the frame rate stays low. It then starts over. */
export function createFrameWatch(): (ms: number) => boolean {
	let frames: number[] = [];
	let total = 0;
	let slow = 0;
	return (ms) => {
		frames.push(ms);
		total += ms;
		if (total < WINDOW_MS) return false;
		// The median ignores a few long frames, such as an image decode.
		const median = frames.sort((a, b) => a - b)[Math.floor(frames.length / 2)]!;
		frames = [];
		total = 0;
		slow = median > SLOW_FRAME_MS ? slow + 1 : 0;
		if (slow < SLOW_WINDOWS) return false;
		slow = 0;
		return true;
	};
}
