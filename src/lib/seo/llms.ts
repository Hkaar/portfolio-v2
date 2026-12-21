import { getUi, interpolate, localePath, type Locale } from '../i18n/index.ts';

// `/llms.txt` (https://llmstxt.org): a Markdown index that lets language models find the
// site's key pages without parsing HTML. English, with the Indonesian pages listed as optional.

type Entry = { title: string; path: string; summary?: string | null };

export type LlmsInput = {
	site: URL;
	name: string;
	alias?: string | null;
	jobTitle?: string | null;
	location?: string | null;
	summary?: string | null;
	projects: readonly Entry[];
	posts: Record<Locale, readonly Entry[]>;
};

// Markdown link text must not close the bracket early, and a summary stays on one line.
const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

function link(site: URL, { title, path, summary }: Entry): string {
	const line = `- [${clean(title).replace(/[[\]]/g, '')}](${new URL(path, site).href})`;
	return summary?.trim() ? `${line}: ${clean(summary)}` : line;
}

function section(heading: string, lines: readonly string[]): string[] {
	return lines.length ? ['', `## ${heading}`, '', ...lines] : [];
}

export function buildLlmsTxt(input: LlmsInput): string {
	const { site, name } = input;
	const en = getUi('en');
	const id = getUi('id');
	const who = [
		input.alias ? `${name} (also known as ${input.alias})` : name,
		input.jobTitle ? `is a ${input.jobTitle}` : null,
		input.location ? `based in ${input.location}` : null,
	]
		.filter(Boolean)
		.join(' ');
	const pages: Entry[] = [
		{
			title: en.nav.about,
			path: '/about',
			summary: interpolate(en.seo.aboutDescription, { name }),
		},
		{ title: en.nav.projects, path: '/projects', summary: en.projects.intro },
		{ title: en.nav.blog, path: '/blog', summary: en.blog.intro },
		{ title: en.nav.contact, path: '/contact', summary: en.contact.intro },
		{ title: `${en.nav.resume} (PDF)`, path: '/resume.pdf' },
	];
	const optional: Entry[] = [
		{ title: `${id.nav.home} (Indonesian)`, path: localePath('/', 'id') },
		...input.posts.id.map((post) => ({ ...post, path: localePath(post.path, 'id') })),
		{ title: 'RSS (English)', path: '/rss.xml' },
		{ title: 'RSS (Indonesian)', path: localePath('/rss.xml', 'id') },
	];
	return [
		`# ${name}`,
		...(input.summary?.trim() ? ['', `> ${clean(input.summary)}`] : []),
		'',
		`${who}. This is their portfolio: case studies, a blog, a CV and a contact form. Pages are in English; Indonesian versions live under /id.`,
		...section(
			'Pages',
			pages.map((page) => link(site, page)),
		),
		...section(
			en.nav.projects,
			input.projects.map((project) => link(site, project)),
		),
		...section(
			en.nav.blog,
			input.posts.en.map((post) => link(site, post)),
		),
		...section(
			'Optional',
			optional.map((entry) => link(site, entry)),
		),
		'',
	].join('\n');
}
