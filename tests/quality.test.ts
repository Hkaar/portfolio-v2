import { describe, expect, it } from 'vitest';
import { createFrameWatch, startQuality } from '../src/lib/quality.ts';

/** Feeds `seconds` of equal frames and counts how often the watch reports a low frame rate. */
function drops(watch: (ms: number) => boolean, ms: number, seconds: number): number {
	let count = 0;
	for (let time = 0; time < seconds * 1000; time += ms) if (watch(ms)) count += 1;
	return count;
}

describe('startQuality', () => {
	it.each([
		[8, 8, 'high'],
		[2, 8, 'medium'],
		[8, 4, 'medium'],
		// Safari and Firefox do not report memory.
		[4, undefined, 'high'],
	])('%s cores and %s GB start at %s', (cores, memory, expected) => {
		expect(startQuality(cores, memory)).toBe(expected);
	});
});

describe('createFrameWatch', () => {
	it.each([
		['120 Hz', 8.3],
		['60 Hz', 16.7],
		['50 Hz', 20],
	])('accepts a steady %s', (_name, ms) => {
		expect(drops(createFrameWatch(), ms, 10)).toBe(0);
	});

	it('reports 30 fps once in the first 2 to 3 seconds, then starts over', () => {
		const watch = createFrameWatch();
		expect(drops(watch, 33, 1.5)).toBe(0);
		expect(drops(watch, 33, 1.5)).toBe(1);
	});

	it('ignores one slow second and single long frames', () => {
		const watch = createFrameWatch();
		expect(drops(watch, 50, 1)).toBe(0);
		expect(drops(watch, 16, 2)).toBe(0);
		for (let i = 0; i < 20; i += 1) {
			expect(watch(200)).toBe(false);
			expect(drops(watch, 16, 0.5)).toBe(0);
		}
	});
});
