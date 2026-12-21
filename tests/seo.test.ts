import { describe, expect, it } from 'vitest';
import type { PersonQueryResult, SiteSettings } from '../src/sanity.types.ts';
import { blogPostingNode, breadcrumbNode, personId, personNode } from '../src/lib/seo/jsonld.ts';
import { buildLlmsTxt } from '../src/lib/seo/llms.ts';
import { lastmodByPath } from '../src/lib/seo/sitemap.ts';

const site = new URL('https://x.test');

const settings = {
	_id: 'siteSettings',
	_type: 'siteSettings',
	_createdAt: '',
	_updatedAt: '',
	_rev: '',
	name: 'Shava Jaya',
	alias: 'Hkaar',
	title: { _type: 'localeString', en: 'Product Engineer', id: 'Product Engineer' },
	location: 'Jakarta',
	socials: [{ _type: 'social', _key: 'a', platform: 'github', url: 'https://github.com/hkaar' }],
} satisfies SiteSettings;

describe('personNode', () => {
	const facts: PersonQueryResult = {
		skills: [{ name: 'Astro' }, { name: ' Astro ' }, { name: null }, { name: 'Figma' }],
		worksFor: [{ name: 'Acme', url: 'https://acme.test' }, {}],
		alumniOf: [
			{ name: 'Uni', url: null },
			{ name: 'Uni', url: null },
		],
	};

	it('keeps one stable @id across locales and dedupes skills and schools', () => {
		const en = personNode({ settings, facts, locale: 'en', site });
		const id = personNode({ settings, facts, locale: 'id', site });
		expect(en['@id']).toBe('https://x.test/#person');
		expect(id['@id']).toBe(en['@id']);
		expect(en.alternateName).toBe('Hkaar');
		expect(en.knowsAbout).toEqual(['Astro', 'Figma']);
		expect(en.worksFor).toEqual([
			{ '@type': 'Organization', name: 'Acme', url: 'https://acme.test' },
		]);
		expect(en.alumniOf).toEqual([
			{ '@type': 'EducationalOrganization', name: 'Uni', url: undefined },
		]);
	});

	it('drops empty CV facts instead of emitting empty arrays', () => {
		const node = personNode({
			settings,
			facts: { skills: [], worksFor: [], alumniOf: [] },
			locale: 'en',
			site,
		});
		const json = JSON.parse(JSON.stringify(node));
		expect(json).not.toHaveProperty('knowsAbout');
		expect(json).not.toHaveProperty('worksFor');
		expect(json).not.toHaveProperty('alumniOf');
	});
});

describe('blogPostingNode', () => {
	it('attributes the post to the Person @id and falls back to datePublished', () => {
		const node = blogPostingNode({
			title: 'Post',
			url: 'https://x.test/blog/post',
			image: 'https://x.test/og.png',
			author: 'Shava Jaya',
			locale: 'en',
			site,
			datePublished: '2025-01-01T00:00:00Z',
			keywords: ['design', 'process'],
		});
		expect(node.author).toMatchObject({ '@id': personId(site) });
		expect(node.dateModified).toBe('2025-01-01T00:00:00Z');
		expect(node.keywords).toBe('design, process');
	});
});

describe('breadcrumbNode', () => {
	it('numbers items from 1 in order', () => {
		const node = breadcrumbNode([
			{ name: 'Home', url: 'https://x.test/' },
			{ name: 'Blog', url: 'https://x.test/blog' },
		]);
		expect(node.itemListElement).toEqual([
			{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://x.test/' },
			{ '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://x.test/blog' },
		]);
	});
});

describe('lastmodByPath', () => {
	it('dates detail pages by their document and lists by their newest item, per locale', () => {
		const map = lastmodByPath({
			projects: [
				{ slug: 'a', _updatedAt: '2025-01-01T00:00:00Z' },
				{ slug: 'b', _updatedAt: '2025-03-01T00:00:00Z' },
			],
			posts: [
				{ slug: 'p', language: 'en', _updatedAt: '2025-02-01T00:00:00Z' },
				{ slug: 'q', language: 'id', _updatedAt: '2025-04-01T00:00:00Z' },
				{ slug: 'r', language: null, _updatedAt: '2026-01-01T00:00:00Z' },
			],
		});
		expect(map.get('/projects/a')).toBe('2025-01-01T00:00:00Z');
		expect(map.get('/id/projects/a')).toBe('2025-01-01T00:00:00Z');
		expect(map.get('/projects')).toBe('2025-03-01T00:00:00Z');
		expect(map.get('/blog')).toBe('2025-02-01T00:00:00Z');
		expect(map.get('/id/blog')).toBe('2025-04-01T00:00:00Z');
		expect(map.has('/blog/r')).toBe(false);
	});
});

describe('buildLlmsTxt', () => {
	it('lists absolute links with one-line summaries and keeps link text intact', () => {
		const text = buildLlmsTxt({
			site,
			name: 'Shava Jaya',
			alias: 'Hkaar',
			jobTitle: 'Product Engineer',
			summary: 'Builds\nproducts.',
			projects: [{ title: 'A [beta]', path: '/projects/a', summary: 'One\n  line.' }],
			posts: {
				en: [{ title: 'Post', path: '/blog/p' }],
				id: [{ title: 'Tulisan', path: '/blog/q' }],
			},
		});
		expect(text.startsWith('# Shava Jaya\n\n> Builds products.\n')).toBe(true);
		expect(text).toContain('- [A beta](https://x.test/projects/a): One line.');
		expect(text).toContain('- [Post](https://x.test/blog/p)\n');
		expect(text).toContain('- [Tulisan](https://x.test/id/blog/q)');
		expect(text).toContain('Shava Jaya (also known as Hkaar) is a Product Engineer.');
	});

	it('omits a section with no entries', () => {
		const text = buildLlmsTxt({ site, name: 'N', projects: [], posts: { en: [], id: [] } });
		expect(text).not.toContain('## Projects');
		expect(text).toContain('## Pages');
	});
});
