import { describe, expect, it } from 'vitest';
import {
	localizeBlocks,
	prevNext,
	toProjectDetail,
	toProjectListItem,
	type RawBodyBlock,
	type RawProjectDetail,
} from '../src/lib/projects/model.ts';

const text = (en: string, id = '') => ({ en, id });
const picture = (name: string) => ({
	alt: text(`${name} alt`, `${name} alt id`),
	image: { asset: { _ref: `image-${name}`, _type: 'reference' }, dims: { width: 1, height: 1 } },
});

function raw(overrides: Partial<RawProjectDetail> = {}): RawProjectDetail {
	return {
		_id: 'p1',
		_updatedAt: '2025-01-01T00:00:00Z',
		slug: 'alpha',
		title: text('Alpha', 'Alfa'),
		summary: text('English summary', 'Ringkasan'),
		type: 'client',
		role: text('Lead', ''),
		year: 2024,
		featured: true,
		cover: picture('cover'),
		stack: [{ _id: 's1', name: 'React', slug: 'react' }],
		company: { name: 'Acme' },
		heroVideo: null,
		gallery: [picture('g1'), { alt: text('no image'), image: null }],
		links: [],
		metrics: [],
		body: { en: [], id: [] },
		seo: null,
		...overrides,
	};
}

describe('prevNext', () => {
	const items = [{ slug: 'a' }, { slug: 'b' }, { slug: 'c' }];

	it('returns the neighbours of a middle item', () => {
		expect(prevNext(items, 'b')).toEqual({ prev: { slug: 'a' }, next: { slug: 'c' } });
	});

	it('wraps at both ends of the list', () => {
		expect(prevNext(items, 'a').prev).toEqual({ slug: 'c' });
		expect(prevNext(items, 'c').next).toEqual({ slug: 'a' });
	});

	it('has no neighbours for a single project or an unknown slug', () => {
		expect(prevNext([{ slug: 'a' }], 'a')).toEqual({ prev: null, next: null });
		expect(prevNext(items, 'missing')).toEqual({ prev: null, next: null });
	});
});

describe('localized body', () => {
	it('falls back to English blocks when the page locale has none', () => {
		const body: RawBodyBlock[] = [{ _type: 'block', _key: 'k1', style: 'normal', children: [] }];
		const detail = toProjectDetail(raw({ body: { en: body, id: [] } }), 'id');
		expect(detail?.body.map((block) => block._key)).toEqual(['k1']);
	});

	it('drops image blocks whose image is missing instead of rendering a broken figure', () => {
		const blocks: RawBodyBlock[] = [
			{ _type: 'imageBlock', _key: 'ok', caption: text('Shot'), picture: picture('shot') },
			{
				_type: 'imageBlock',
				_key: 'bad',
				caption: text('Gone'),
				picture: { alt: text('x'), image: null },
			},
		];
		const local = localizeBlocks(blocks, 'en');
		expect(local.map((block) => block._key)).toEqual(['ok']);
		expect(local[0]).toMatchObject({ _type: 'imageBlock', caption: 'Shot' });
	});

	it('resolves a metric row label into the page locale', () => {
		const local = localizeBlocks(
			[
				{
					_type: 'metricRowBlock',
					_key: 'm',
					items: [{ value: '3x', label: text('Faster', 'Lebih cepat') }],
				},
			],
			'id',
		);
		expect(local[0]).toMatchObject({ items: [{ value: '3x', label: 'Lebih cepat' }] });
	});
});

describe('project list item', () => {
	it('builds a locale-prefixed detail href', () => {
		expect(toProjectListItem(raw(), 'id')?.href).toBe('/id/projects/alpha');
		expect(toProjectListItem(raw(), 'en')?.href).toBe('/projects/alpha');
	});

	it('is absent for a project without a slug', () => {
		expect(toProjectListItem(raw({ slug: null }), 'en')).toBeNull();
	});
});
