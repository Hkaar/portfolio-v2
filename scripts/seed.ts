/**
 * Seeds the Sanity dataset with placeholder content for M1 (npm run seed).
 *
 * Idempotent: every document has a deterministic _id and is written with createOrReplace;
 * placeholder SVG images are uploaded on each run (Sanity dedupes identical files).
 * Requires PUBLIC_SANITY_PROJECT_ID and SANITY_API_WRITE_TOKEN in .env. Refuses `production`.
 */
import { createClient, type SanityClient } from '@sanity/client';

process.loadEnvFile('.env');

function requireEnv(name: string): string {
	const value = process.env[name];
	if (!value) throw new Error(`${name} is missing in .env`);
	return value;
}

const projectId = requireEnv('PUBLIC_SANITY_PROJECT_ID');
const token = requireEnv('SANITY_API_WRITE_TOKEN');
const dataset = process.env.PUBLIC_SANITY_DATASET ?? 'development';
if (dataset === 'production') throw new Error('Refusing to seed the production dataset');

type Doc = { _id: string; _type: string; [field: string]: unknown };
type Lang = 'en' | 'id';
type Pair = { en: string; id: string };

const assetIds = new Map<string, string>();

function assetId(key: string): string {
	const id = assetIds.get(key);
	if (!id) throw new Error(`Image ${key} was not uploaded`);
	return id;
}

let keyCounter = 0;
/** Unique, deterministic _key values (stable across runs because build order is fixed). */
function nextKey(): string {
	return `k${(keyCounter++).toString(36)}`;
}

/** Lexorank-style rank string; sorts by insertion index. */
function rank(index: number): string {
	return `0|${(index + 1).toString(36).padStart(6, '0')}:`;
}

const loc = (pair: Pair) => ({ _type: 'localeString', en: pair.en, id: pair.id });
const locText = (pair: Pair) => ({ _type: 'localeText', en: pair.en, id: pair.id });
const slugOf = (current: string) => ({ _type: 'slug', current });
const refTo = (_id: string) => ({ _type: 'reference', _ref: _id });
const imageRef = (key: string) => ({
	_type: 'image',
	asset: { _type: 'reference', _ref: assetId(key) },
});
const imageWithAlt = (key: string, alt: Pair) => ({
	_key: nextKey(),
	_type: 'imageWithAlt',
	image: imageRef(key),
	alt: loc(alt),
});
const metric = (value: string, label: Pair) => ({
	_key: nextKey(),
	_type: 'metric',
	value,
	label: loc(label),
});

function span(text: string, marks: string[] = []) {
	return { _type: 'span', _key: nextKey(), text, marks };
}

function paragraph(style: 'normal' | 'h2' | 'h3', text: string) {
	return { _type: 'block', _key: nextKey(), style, markDefs: [], children: [span(text)] };
}

function linkedParagraph(before: string, label: string, href: string, after: string) {
	const markKey = nextKey();
	return {
		_type: 'block',
		_key: nextKey(),
		style: 'normal',
		markDefs: [{ _key: markKey, _type: 'link', href }],
		children: [span(before), span(label, [markKey]), span(after)],
	};
}

/** Project body in one language; covers every custom portable-text block type. */
function projectBody(lang: Lang) {
	const t = (pair: Pair) => pair[lang];
	return [
		paragraph('h2', t({ en: 'Context', id: 'Konteks' })),
		paragraph(
			'normal',
			t({
				en: 'The team needed a portfolio that editors could change without a developer.',
				id: 'Tim membutuhkan portofolio yang bisa diubah editor tanpa developer.',
			}),
		),
		{
			_type: 'imageBlock',
			_key: nextKey(),
			image: imageWithAlt('project-hkaar-body-1', {
				en: 'Dashboard overview',
				id: 'Ikhtisar dasbor',
			}),
		},
		paragraph('h3', t({ en: 'What shipped', id: 'Yang dirilis' })),
		...[
			{ en: 'Schema-driven sections', id: 'Bagian yang digerakkan skema' },
			{ en: 'Bilingual content', id: 'Konten dua bahasa' },
		].map((item) => ({
			_type: 'block',
			_key: nextKey(),
			style: 'normal',
			listItem: 'bullet',
			level: 1,
			markDefs: [],
			children: [span(t(item))],
		})),
		linkedParagraph(
			t({ en: 'Read the ', id: 'Baca ' }),
			t({ en: 'design notes', id: 'catatan desain' }),
			'https://example.com/design-notes',
			t({ en: ' for details.', id: ' untuk detail.' }),
		),
		{
			_type: 'galleryBlock',
			_key: nextKey(),
			images: [
				imageWithAlt('project-hkaar-gallery-1', { en: 'Home page', id: 'Halaman utama' }),
				imageWithAlt('project-hkaar-gallery-2', { en: 'Project page', id: 'Halaman proyek' }),
			],
		},
		{
			_type: 'codeBlock',
			_key: nextKey(),
			language: 'ts',
			code: "export const sections = ['hero', 'work', 'contact'] as const;",
		},
		{
			_type: 'calloutBlock',
			_key: nextKey(),
			tone: 'tip',
			text: t({
				en: 'Keep section anchors lowercase so links stay stable.',
				id: 'Gunakan anchor huruf kecil agar tautan tetap stabil.',
			}),
		},
		{
			_type: 'metricRowBlock',
			_key: nextKey(),
			metrics: [
				metric('3x', { en: 'Faster content edits', id: 'Edit konten lebih cepat' }),
				metric('0', { en: 'Developer tickets per edit', id: 'Tiket developer per edit' }),
			],
		},
		{
			_type: 'beforeAfterBlock',
			_key: nextKey(),
			before: imageWithAlt('project-hkaar-before', { en: 'Before', id: 'Sebelum' }),
			after: imageWithAlt('project-hkaar-after', { en: 'After', id: 'Sesudah' }),
		},
		paragraph('normal', t({ en: 'Thanks for reading.', id: 'Terima kasih sudah membaca.' })),
	];
}

/** Placeholder SVGs; labels are fixed strings from this file (no XML escaping needed). */
function svgFor(label: string, width: number, height: number, bg: string, fg: string): string {
	const fontSize = Math.round(height / 10);
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${bg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="${fontSize}" fill="${fg}">${label}</text></svg>`;
}

type ImageSpec = {
	key: string;
	label: string;
	width: number;
	height: number;
	bg: string;
	fg: string;
};

const ORGANIZATIONS = [
	{ slug: 'northwind-labs', name: 'Northwind Labs' },
	{ slug: 'brightline-health', name: 'Brightline Health' },
	{ slug: 'kopi-digital', name: 'Kopi Digital' },
	{ slug: 'lumen-robotics', name: 'Lumen Robotics' },
	{ slug: 'example-university', name: 'Example University' },
	{ slug: 'hkaar-studio', name: 'Hkaar Studio' },
];

const LOGO_SPECS: ImageSpec[] = ORGANIZATIONS.flatMap((org) => [
	{
		key: `logo-${org.slug}-light`,
		label: org.name,
		width: 320,
		height: 120,
		bg: '#ffffff',
		fg: '#111111',
	},
	{
		key: `logo-${org.slug}-dark`,
		label: org.name,
		width: 320,
		height: 120,
		bg: '#111111',
		fg: '#ffffff',
	},
]);

const IMAGE_SPECS: ImageSpec[] = [
	...LOGO_SPECS,
	{ key: 'avatar', label: 'Shava Jaya', width: 400, height: 400, bg: '#d9d9d9', fg: '#111111' },
	{
		key: 'project-hkaar-cover',
		label: 'Hkaar Portfolio',
		width: 1600,
		height: 1000,
		bg: '#222222',
		fg: '#f5f5f5',
	},
	{
		key: 'project-hkaar-gallery-1',
		label: 'Home',
		width: 1600,
		height: 1000,
		bg: '#333333',
		fg: '#f5f5f5',
	},
	{
		key: 'project-hkaar-gallery-2',
		label: 'Project',
		width: 1600,
		height: 1000,
		bg: '#444444',
		fg: '#f5f5f5',
	},
	{
		key: 'project-hkaar-body-1',
		label: 'Dashboard',
		width: 1600,
		height: 1000,
		bg: '#555555',
		fg: '#f5f5f5',
	},
	{
		key: 'project-hkaar-before',
		label: 'Before',
		width: 1600,
		height: 1000,
		bg: '#666666',
		fg: '#f5f5f5',
	},
	{
		key: 'project-hkaar-after',
		label: 'After',
		width: 1600,
		height: 1000,
		bg: '#777777',
		fg: '#f5f5f5',
	},
	{
		key: 'project-northwind-cover',
		label: 'Northwind Dashboard',
		width: 1600,
		height: 1000,
		bg: '#2a3b4c',
		fg: '#f5f5f5',
	},
	{
		key: 'project-brightline-cover',
		label: 'Brightline Scheduling',
		width: 1600,
		height: 1000,
		bg: '#3b2a4c',
		fg: '#f5f5f5',
	},
	{
		key: 'project-side-cover',
		label: 'Side Project',
		width: 1600,
		height: 1000,
		bg: '#4c3b2a',
		fg: '#f5f5f5',
	},
	{
		key: 'project-school-cover',
		label: 'Capstone',
		width: 1600,
		height: 1000,
		bg: '#2a4c3b',
		fg: '#f5f5f5',
	},
	{
		key: 'testimonial-avatar-1',
		label: 'Avatar 1',
		width: 400,
		height: 400,
		bg: '#cccccc',
		fg: '#111111',
	},
	{
		key: 'testimonial-avatar-2',
		label: 'Avatar 2',
		width: 400,
		height: 400,
		bg: '#bbbbbb',
		fg: '#111111',
	},
	{
		key: 'testimonial-avatar-3',
		label: 'Avatar 3',
		width: 400,
		height: 400,
		bg: '#aaaaaa',
		fg: '#111111',
	},
	{
		key: 'post-cover-status',
		label: 'Status pages',
		width: 1600,
		height: 900,
		bg: '#1f2d3d',
		fg: '#f5f5f5',
	},
	{
		key: 'post-cover-type',
		label: 'Type scale',
		width: 1600,
		height: 900,
		bg: '#3d1f2d',
		fg: '#f5f5f5',
	},
];

async function uploadImages(client: SanityClient): Promise<void> {
	// Sequential: parallel uploads exceed Sanity's in-flight limit (HTTP 429).
	for (const spec of IMAGE_SPECS) {
		const svg = svgFor(spec.label, spec.width, spec.height, spec.bg, spec.fg);
		const asset = await client.assets.upload('image', Buffer.from(svg), {
			filename: `${spec.key}.svg`,
			contentType: 'image/svg+xml',
			title: spec.label,
		});
		assetIds.set(spec.key, asset._id);
	}
}

function buildDocuments(): Doc[] {
	const docs: Doc[] = [];

	// Singletons
	docs.push({
		_id: 'siteSettings',
		_type: 'siteSettings',
		name: 'Shava Jaya',
		alias: 'Hkaar',
		title: loc({ en: 'Product Engineer', id: 'Product Engineer' }),
		tagline: loc({
			en: 'I build product interfaces that stay fast and easy to change.',
			id: 'Saya membangun antarmuka produk yang cepat dan mudah diubah.',
		}),
		shortBio: locText({
			en: 'Product engineer working across design systems, frontend and content tooling.',
			id: 'Product engineer yang bekerja di sistem desain, frontend, dan perkakas konten.',
		}),
		longBio: {
			en: [
				paragraph(
					'normal',
					'Shava builds products from the first prototype to the production system.',
				),
			],
			id: [
				paragraph(
					'normal',
					'Shava membangun produk dari prototipe pertama hingga sistem produksi.',
				),
			],
		},
		avatar: imageWithAlt('avatar', { en: 'Shava Jaya portrait', id: 'Potret Shava Jaya' }),
		location: 'Jakarta, Indonesia',
		timezone: 'Asia/Jakarta',
		email: 'hello@example.com',
		socials: [
			{ _key: nextKey(), _type: 'social', platform: 'github', url: 'https://github.com/hkaar' },
			{
				_key: nextKey(),
				_type: 'social',
				platform: 'linkedin',
				url: 'https://www.linkedin.com/in/hkaar',
			},
		],
	});

	docs.push({
		_id: 'status',
		_type: 'status',
		availability: 'open-to-work',
		headline: loc({ en: 'Open for product work', id: 'Terbuka untuk proyek produk' }),
		currentlyBuilding: loc({ en: 'A content-driven portfolio', id: 'Portofolio berbasis konten' }),
		currentlyLearning: loc({ en: 'Motion design', id: 'Desain gerak' }),
		basedIn: 'Jakarta',
		updatedAt: '2025-01-15T09:00:00Z',
	});

	docs.push({
		_id: 'resume',
		_type: 'resume',
		useOverride: false,
		includeSections: ['summary', 'experience', 'education'],
	});

	docs.push({
		_id: 'homePage',
		_type: 'homePage',
		sections: [
			{
				_key: nextKey(),
				_type: 'heroSection',
				enabled: true,
				anchorId: 'top',
				media: { _type: 'heroMedia', type: 'placeholder', overlay: 'light' },
				showreelUrl: 'https://vimeo.com/76979871',
			},
			{ _key: nextKey(), _type: 'aboutSection', enabled: true, anchorId: 'about' },
			{
				_key: nextKey(),
				_type: 'featuredProjectsSection',
				enabled: true,
				anchorId: 'work',
				layout: 'stack',
				limit: 3,
				projects: [
					refTo('project-hkaar-portfolio'),
					refTo('project-northwind-dashboard'),
					refTo('project-brightline-scheduling'),
				],
			},
			{
				_key: nextKey(),
				_type: 'skillsSection',
				enabled: true,
				anchorId: 'skills',
				onlyFeatured: true,
			},
			{
				_key: nextKey(),
				_type: 'experienceSection',
				enabled: true,
				anchorId: 'experience',
				limit: 3,
			},
			{
				_key: nextKey(),
				_type: 'educationSection',
				enabled: true,
				anchorId: 'education',
				limit: 2,
			},
			{
				_key: nextKey(),
				_type: 'achievementsSection',
				enabled: true,
				anchorId: 'achievements',
				limit: 3,
			},
			{
				_key: nextKey(),
				_type: 'githubSection',
				enabled: true,
				anchorId: 'github',
				username: 'hkaar',
				showLanguages: true,
			},
			{ _key: nextKey(), _type: 'testimonialsSection', enabled: true, anchorId: 'testimonials' },
			{
				_key: nextKey(),
				_type: 'latestPostsSection',
				enabled: true,
				anchorId: 'writing',
				limit: 2,
			},
			{
				_key: nextKey(),
				_type: 'contactCtaSection',
				enabled: true,
				anchorId: 'contact',
				text: locText({
					en: 'Have a product idea, a team to join or a question? Send a message and I reply within a few days.',
					id: 'Punya ide produk, tim yang ingin bergabung, atau pertanyaan? Kirim pesan dan saya balas dalam beberapa hari.',
				}),
			},
		],
	});

	// Skill categories and skills
	const categories = [
		{ slug: 'frontend', en: 'Frontend', id: 'Frontend' },
		{ slug: 'backend', en: 'Backend', id: 'Backend' },
		{ slug: 'data', en: 'Data and AI', id: 'Data dan AI' },
		{ slug: 'tooling', en: 'Tooling', id: 'Perkakas' },
		{ slug: 'design', en: 'Design', id: 'Desain' },
	];
	categories.forEach((category, index) => {
		docs.push({
			_id: `skillCategory-${category.slug}`,
			_type: 'skillCategory',
			title: loc({ en: category.en, id: category.id }),
			orderRank: rank(index),
		});
	});

	const skills: Array<{ name: string; category: string; featured: boolean; years: number }> = [
		{ name: 'React', category: 'frontend', featured: true, years: 6 },
		{ name: 'TypeScript', category: 'frontend', featured: true, years: 7 },
		{ name: 'Astro', category: 'frontend', featured: true, years: 2 },
		{ name: 'Tailwind CSS', category: 'frontend', featured: false, years: 4 },
		{ name: 'Node.js', category: 'backend', featured: true, years: 7 },
		{ name: 'PostgreSQL', category: 'backend', featured: true, years: 5 },
		{ name: 'GraphQL', category: 'backend', featured: false, years: 3 },
		{ name: 'Python', category: 'data', featured: false, years: 4 },
		{ name: 'SQL', category: 'data', featured: false, years: 6 },
		{ name: 'LLM integration', category: 'data', featured: false, years: 1 },
		{ name: 'Git', category: 'tooling', featured: false, years: 8 },
		{ name: 'Docker', category: 'tooling', featured: false, years: 5 },
		{ name: 'CI/CD', category: 'tooling', featured: false, years: 5 },
		{ name: 'Figma', category: 'design', featured: true, years: 6 },
		{ name: 'Motion design', category: 'design', featured: false, years: 2 },
		{ name: 'Design systems', category: 'design', featured: false, years: 4 },
	];
	skills.forEach((skill, index) => {
		const slug = skill.name
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/(^-|-$)/g, '');
		docs.push({
			_id: `skill-${slug}`,
			_type: 'skill',
			name: skill.name,
			slug: slugOf(slug),
			category: refTo(`skillCategory-${skill.category}`),
			icon: slug,
			featured: skill.featured,
			years: skill.years,
			orderRank: rank(index),
		});
	});

	// Organizations
	ORGANIZATIONS.forEach((org) => {
		docs.push({
			_id: `organization-${org.slug}`,
			_type: 'organization',
			name: org.name,
			logo: {
				_type: 'logoPair',
				light: imageRef(`logo-${org.slug}-light`),
				dark: imageRef(`logo-${org.slug}-dark`),
			},
			url: `https://example.com/${org.slug}`,
		});
	});

	// Projects
	docs.push({
		_id: 'project-hkaar-portfolio',
		_type: 'project',
		title: loc({ en: 'Hkaar Portfolio', id: 'Portofolio Hkaar' }),
		slug: slugOf('hkaar-portfolio'),
		summary: locText({
			en: 'A content-driven portfolio with an editable home page and project case studies.',
			id: 'Portofolio berbasis konten dengan halaman utama dan studi kasus yang bisa diedit.',
		}),
		type: 'product',
		role: loc({ en: 'Product engineer', id: 'Product engineer' }),
		year: 2025,
		company: refTo('organization-hkaar-studio'),
		stack: [refTo('skill-react'), refTo('skill-typescript'), refTo('skill-astro')],
		featured: true,
		cover: imageWithAlt('project-hkaar-cover', { en: 'Portfolio cover', id: 'Sampul portofolio' }),
		gallery: [
			imageWithAlt('project-hkaar-gallery-1', { en: 'Home page', id: 'Halaman utama' }),
			imageWithAlt('project-hkaar-gallery-2', { en: 'Project page', id: 'Halaman proyek' }),
		],
		links: [
			{
				_key: nextKey(),
				_type: 'link',
				label: loc({ en: 'Live site', id: 'Situs langsung' }),
				url: 'https://example.com/hkaar',
				kind: 'live',
			},
		],
		metrics: [metric('3x', { en: 'Faster content edits', id: 'Edit konten lebih cepat' })],
		body: { en: projectBody('en'), id: projectBody('id') },
		orderRank: rank(0),
	});

	docs.push({
		_id: 'project-northwind-dashboard',
		_type: 'project',
		title: loc({ en: 'Northwind Dashboard', id: 'Dasbor Northwind' }),
		slug: slugOf('northwind-dashboard'),
		summary: locText({
			en: 'Operations dashboard for a logistics client.',
			id: 'Dasbor operasional untuk klien logistik.',
		}),
		type: 'client',
		role: loc({ en: 'Frontend lead', id: 'Lead frontend' }),
		year: 2024,
		company: refTo('organization-northwind-labs'),
		stack: [refTo('skill-react'), refTo('skill-node-js'), refTo('skill-postgresql')],
		featured: true,
		cover: imageWithAlt('project-northwind-cover', { en: 'Dashboard cover', id: 'Sampul dasbor' }),
		gallery: [],
		links: [],
		metrics: [],
		orderRank: rank(1),
	});

	docs.push({
		_id: 'project-brightline-scheduling',
		_type: 'project',
		title: loc({ en: 'Brightline Scheduling', id: 'Penjadwalan Brightline' }),
		slug: slugOf('brightline-scheduling'),
		summary: locText({
			en: 'Scheduling flow for a clinic network.',
			id: 'Alur penjadwalan untuk jaringan klinik.',
		}),
		type: 'side',
		role: loc({ en: 'Solo developer', id: 'Developer tunggal' }),
		year: 2023,
		stack: [refTo('skill-typescript'), refTo('skill-node-js')],
		featured: true,
		cover: imageWithAlt('project-brightline-cover', {
			en: 'Scheduling cover',
			id: 'Sampul penjadwalan',
		}),
		gallery: [],
		links: [],
		metrics: [],
		orderRank: rank(2),
	});

	docs.push({
		_id: 'project-capstone-lab',
		_type: 'project',
		title: loc({ en: 'Capstone Lab', id: 'Lab Capstone' }),
		slug: slugOf('capstone-lab'),
		summary: locText({
			en: 'Robotics lab scheduling tool built for a university course.',
			id: 'Alat penjadwalan lab robotika untuk mata kuliah universitas.',
		}),
		type: 'school',
		role: loc({ en: 'Team member', id: 'Anggota tim' }),
		year: 2019,
		company: refTo('organization-example-university'),
		stack: [refTo('skill-python'), refTo('skill-sql')],
		featured: false,
		cover: imageWithAlt('project-school-cover', { en: 'Capstone cover', id: 'Sampul capstone' }),
		gallery: [],
		links: [],
		metrics: [],
		orderRank: rank(3),
	});

	// Experience, education, achievements
	docs.push(
		{
			_id: 'experience-northwind-senior',
			_type: 'experience',
			role: loc({ en: 'Senior Product Engineer', id: 'Senior Product Engineer' }),
			company: refTo('organization-northwind-labs'),
			location: 'Remote',
			startDate: '2023-03-01',
			bullets: [
				loc({
					en: 'Led the frontend for the dashboard product.',
					id: 'Memimpin frontend produk dasbor.',
				}),
				loc({
					en: "Cut the dashboard's initial load time by half.",
					id: 'Memangkas waktu muat awal dasbor hingga separuh.',
				}),
				loc({
					en: 'Mentored two junior engineers.',
					id: 'Membimbing dua engineer junior.',
				}),
			],
			featured: true,
		},
		{
			_id: 'experience-brightline-product',
			_type: 'experience',
			role: loc({ en: 'Product Engineer', id: 'Product Engineer' }),
			company: refTo('organization-brightline-health'),
			location: 'Jakarta',
			startDate: '2021-06-01',
			endDate: '2023-02-28',
			bullets: [
				loc({
					en: 'Built scheduling flows for clinic staff.',
					id: 'Membangun alur penjadwalan untuk staf klinik.',
				}),
			],
			featured: false,
		},
		{
			_id: 'experience-kopi-frontend',
			_type: 'experience',
			role: loc({ en: 'Frontend Developer', id: 'Frontend Developer' }),
			company: refTo('organization-kopi-digital'),
			location: 'Bandung',
			startDate: '2019-01-15',
			endDate: '2021-05-31',
			bullets: [
				loc({
					en: 'Shipped marketing sites in Astro.',
					id: 'Merilis situs pemasaran dengan Astro.',
				}),
			],
			featured: false,
		},
		{
			_id: 'experience-hkaar-freelance',
			_type: 'experience',
			role: loc({ en: 'Freelance Web Designer', id: 'Desainer Web Lepas' }),
			company: refTo('organization-hkaar-studio'),
			location: 'Remote',
			startDate: '2017-02-01',
			endDate: '2018-12-31',
			bullets: [
				loc({
					en: 'Designed and built brochure sites for small businesses.',
					id: 'Mendesain dan membangun situs profil untuk usaha kecil.',
				}),
				loc({
					en: 'Handled client briefs from first sketch to launch.',
					id: 'Menangani brief klien dari sketsa pertama hingga rilis.',
				}),
			],
			featured: false,
		},
		{
			_id: 'experience-lumen-intern',
			_type: 'experience',
			role: loc({ en: 'Software Engineering Intern', id: 'Magang Software Engineering' }),
			company: refTo('organization-lumen-robotics'),
			location: 'Bandung',
			startDate: '2016-06-01',
			endDate: '2016-12-31',
			bullets: [
				loc({
					en: 'Wrote tooling to visualise robot sensor logs.',
					id: 'Menulis perkakas untuk memvisualisasikan log sensor robot.',
				}),
				loc({
					en: 'Fixed bugs in the internal telemetry service.',
					id: 'Memperbaiki bug pada layanan telemetri internal.',
				}),
			],
			featured: false,
		},
	);

	docs.push(
		{
			_id: 'education-informatics',
			_type: 'education',
			degree: loc({ en: 'BSc Informatics', id: 'S1 Informatika' }),
			institution: refTo('organization-example-university'),
			startYear: 2015,
			endYear: 2019,
			note: loc({ en: 'Graduated with honors.', id: 'Lulus dengan predikat terbaik.' }),
		},
		{
			_id: 'education-systems-design',
			_type: 'education',
			degree: loc({ en: 'Systems Design course', id: 'Kursus Desain Sistem' }),
			institution: refTo('organization-lumen-robotics'),
			startYear: 2021,
			endYear: 2021,
		},
	);

	docs.push(
		{
			_id: 'achievement-hackathon',
			_type: 'achievement',
			title: loc({ en: 'Hackathon winner', id: 'Pemenang hackathon' }),
			issuer: 'Example Hackathon',
			date: '2022-10-08',
			highlighted: true,
			description: locText({
				en: 'First place for a content-editing prototype.',
				id: 'Juara pertama untuk prototipe editor konten.',
			}),
			link: {
				_key: nextKey(),
				_type: 'link',
				label: loc({ en: 'Event page', id: 'Halaman acara' }),
				url: 'https://example.com/hackathon',
				kind: 'event',
			},
		},
		{
			_id: 'achievement-talk',
			_type: 'achievement',
			title: loc({ en: 'Conference speaker', id: 'Pembicara konferensi' }),
			issuer: 'Example Conf',
			date: '2023-05-20',
			highlighted: true,
			description: locText({
				en: 'Talk on design systems in Astro.',
				id: 'Presentasi tentang sistem desain di Astro.',
			}),
		},
		{
			_id: 'achievement-oss',
			_type: 'achievement',
			title: loc({ en: 'Open source maintainer', id: 'Maintainer open source' }),
			issuer: 'Example OSS',
			date: '2024-02-01',
			highlighted: true,
			description: locText({
				en: 'Maintains a small Tailwind plugin.',
				id: 'Memelihara plugin Tailwind kecil.',
			}),
		},
		{
			_id: 'achievement-award',
			_type: 'achievement',
			title: loc({ en: 'Design award', id: 'Penghargaan desain' }),
			issuer: 'Example Awards',
			date: '2021-06-15',
			description: locText({
				en: 'Recognized for an accessible dashboard design.',
				id: 'Diakui atas desain dasbor yang mudah diakses.',
			}),
		},
		{
			_id: 'achievement-cert',
			_type: 'achievement',
			title: loc({ en: 'Accessibility certification', id: 'Sertifikasi aksesibilitas' }),
			issuer: 'Example Institute',
			date: '2020-09-01',
			description: locText({
				en: 'Certified in web accessibility fundamentals.',
				id: 'Bersertifikat dalam dasar-dasar aksesibilitas web.',
			}),
		},
	);

	// Testimonials (published)
	docs.push(
		{
			_id: 'testimonial-northwind',
			_type: 'testimonial',
			quote: locText({
				en: 'Shava turned a messy brief into a dashboard our team uses daily.',
				id: 'Shava mengubah brief yang berantakan menjadi dasbor yang dipakai tim setiap hari.',
			}),
			author: 'Dewi Lestari',
			authorRole: loc({ en: 'Head of Operations', id: 'Kepala Operasional' }),
			organization: refTo('organization-northwind-labs'),
			avatar: imageWithAlt('testimonial-avatar-1', { en: 'Dewi Lestari', id: 'Dewi Lestari' }),
			project: refTo('project-northwind-dashboard'),
			published: true,
		},
		{
			_id: 'testimonial-brightline',
			_type: 'testimonial',
			quote: locText({
				en: 'Clear communication and fast iterations.',
				id: 'Komunikasi jelas dan iterasi cepat.',
			}),
			author: 'Rama Putra',
			authorRole: loc({ en: 'Clinic Director', id: 'Direktur Klinik' }),
			organization: refTo('organization-brightline-health'),
			avatar: imageWithAlt('testimonial-avatar-2', { en: 'Rama Putra', id: 'Rama Putra' }),
			project: refTo('project-brightline-scheduling'),
			published: true,
		},
		{
			_id: 'testimonial-kopi',
			_type: 'testimonial',
			quote: locText({
				en: 'Reliable frontend work with a strong eye for detail.',
				id: 'Pekerjaan frontend yang andal dengan ketelitian tinggi.',
			}),
			author: 'Sari Wulandari',
			authorRole: loc({ en: 'Marketing Lead', id: 'Lead Pemasaran' }),
			organization: refTo('organization-kopi-digital'),
			avatar: imageWithAlt('testimonial-avatar-3', { en: 'Sari Wulandari', id: 'Sari Wulandari' }),
			published: true,
		},
	);

	// Posts: 2 slugs x en/id, overlapping tags, plus translation metadata
	const posts = [
		{
			slug: 'status-pages',
			cover: 'post-cover-status',
			tags: ['design', 'frontend'],
			title: { en: 'Designing status pages', id: 'Merancang halaman status' },
			excerpt: {
				en: 'Notes on keeping availability honest and easy to scan.',
				id: 'Catatan tentang menjaga ketersediaan tetap jujur dan mudah dipindai.',
			},
			lines: [
				{
					en: 'A status page should answer one question quickly: is the product available right now?',
					id: 'Halaman status harus menjawab satu pertanyaan dengan cepat: apakah produk tersedia sekarang?',
				},
				{
					en: 'Keep the wording short and the timestamp visible.',
					id: 'Gunakan kata-kata singkat dan tampilkan stempel waktu.',
				},
			],
		},
		{
			slug: 'type-scale',
			cover: 'post-cover-type',
			tags: ['frontend', 'process'],
			title: { en: 'Notes on a type scale', id: 'Catatan tentang skala tipografi' },
			excerpt: {
				en: 'Why a small type scale beats a large one.',
				id: 'Mengapa skala tipografi kecil lebih baik dari yang besar.',
			},
			lines: [
				{
					en: 'Fewer sizes make hierarchy easier to read and maintain.',
					id: 'Ukuran yang lebih sedikit membuat hierarki lebih mudah dibaca dan dirawat.',
				},
				{
					en: 'Start from body text and work outward.',
					id: 'Mulai dari teks isi lalu bergerak ke luar.',
				},
			],
		},
	];
	posts.forEach((post, index) => {
		const enId = `post-${post.slug}-en`;
		const idId = `post-${post.slug}-id`;
		for (const lang of ['en', 'id'] as const) {
			docs.push({
				_id: lang === 'en' ? enId : idId,
				_type: 'post',
				language: lang,
				title: post.title[lang],
				slug: slugOf(post.slug),
				excerpt: post.excerpt[lang],
				cover: imageWithAlt(post.cover, { en: post.title.en, id: post.title.id }),
				publishedAt: `2025-0${index + 1}-10T09:00:00Z`,
				tags: post.tags,
				body: post.lines.map((line) => paragraph('normal', line[lang])),
			});
		}
		docs.push({
			_id: `translation.metadata-post-${post.slug}`,
			_type: 'translation.metadata',
			translations: [
				{
					_key: 'en',
					_type: 'internationalizedArrayReferenceValue',
					language: 'en',
					value: { _type: 'reference', _ref: enId, _weak: true },
				},
				{
					_key: 'id',
					_type: 'internationalizedArrayReferenceValue',
					language: 'id',
					value: { _type: 'reference', _ref: idId, _weak: true },
				},
			],
			schemaTypes: ['post'],
		});
	});

	return docs;
}

async function main(): Promise<void> {
	const client = createClient({
		projectId,
		dataset,
		token,
		apiVersion: '2025-02-19',
		useCdn: false,
	});

	await uploadImages(client);
	const docs = buildDocuments();

	const transaction = client.transaction();
	for (const doc of docs) transaction.createOrReplace(doc);
	await transaction.commit();

	console.log(
		`Seeded ${docs.length} documents and ${assetIds.size} images into ${projectId}/${dataset}`,
	);
}

main().catch((error: unknown) => {
	console.error(error);
	process.exitCode = 1;
});
