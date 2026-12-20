import { afterEach, describe, expect, it, vi } from 'vitest';
import { getResumePdf } from '../src/lib/resume/getResumePdf.ts';
import type { ResumeData } from '../src/lib/resume/model.ts';

const data: ResumeData = {
	settings: {
		name: 'Hkaar',
		title: null,
		shortBio: { en: 'Hi', id: null },
		location: null,
		email: null,
		socials: null,
	},
	resume: { useOverride: false, includeSections: ['summary'], overrideFile: null },
	experience: [],
	education: [],
	achievements: [],
	skills: [],
	projects: null,
};

const decode = (bytes: ArrayBuffer) => new TextDecoder().decode(bytes.slice(0, 5));

describe('getResumePdf', () => {
	afterEach(() => vi.restoreAllMocks());

	it('renders a real PDF when no override is set', { timeout: 10000 }, async () => {
		const bytes = await getResumePdf('en', { load: async () => data });
		expect(decode(bytes)).toBe('%PDF-');
	});

	it('returns the uploaded override bytes when useOverride is on', async () => {
		const fetchMock = vi.fn(async () => new Response(new Uint8Array([9, 8, 7])));
		const bytes = await getResumePdf('en', {
			load: async () => ({
				...data,
				resume: {
					useOverride: true,
					includeSections: null,
					overrideFile: { en: 'https://cdn/en.pdf', id: null },
				},
			}),
			fetch: fetchMock as unknown as typeof fetch,
		});
		expect(fetchMock).toHaveBeenCalledWith('https://cdn/en.pdf');
		expect(Array.from(new Uint8Array(bytes))).toEqual([9, 8, 7]);
	});

	it('falls back to the English override when the Indonesian file is empty', async () => {
		const fetchMock = vi.fn(async () => new Response(new Uint8Array([1])));
		await getResumePdf('id', {
			load: async () => ({
				...data,
				resume: {
					useOverride: true,
					includeSections: null,
					overrideFile: { en: 'https://cdn/en.pdf', id: '' },
				},
			}),
			fetch: fetchMock as unknown as typeof fetch,
		});
		expect(fetchMock).toHaveBeenCalledWith('https://cdn/en.pdf');
	});

	it('throws a clear error when the override cannot be fetched', async () => {
		const fetchMock = vi.fn(async () => new Response('nope', { status: 404 }));
		await expect(
			getResumePdf('en', {
				load: async () => ({
					...data,
					resume: {
						useOverride: true,
						includeSections: null,
						overrideFile: { en: 'https://cdn/en.pdf', id: null },
					},
				}),
				fetch: fetchMock as unknown as typeof fetch,
			}),
		).rejects.toThrow(/HTTP 404/);
	});
});
