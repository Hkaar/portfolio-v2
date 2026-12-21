import { getUi, localePath, type Locale } from '../i18n/index.ts';
import { imageUrl, type ImageSource } from '../sanity/image.ts';
import { loadPersonFacts, loadSiteSettings } from '../sanity/loaders.ts';
import {
	blogPostingNode,
	breadcrumbNode,
	creativeWorkNode,
	graph,
	personNode,
	profilePageNode,
	websiteNode,
} from './jsonld.ts';

// Loads the data each page's JSON-LD needs and links the nodes. The builders in jsonld.ts stay pure.

const COVER_WIDTH = 1200;

function requireSite(site: URL | undefined): URL {
	if (!site) throw new Error('PUBLIC_SITE_URL must be set to build JSON-LD.');
	return site;
}

async function loadPersonNode(locale: Locale, site: URL) {
	const [settings, facts] = await Promise.all([loadSiteSettings(), loadPersonFacts()]);
	const avatar = settings.avatar?.image?.asset;
	const image = avatar ? imageUrl({ asset: avatar }, 800) : undefined;
	return { settings, person: personNode({ settings, facts, locale, site, image }) };
}

/** Home: the WebSite and the full Person. */
export async function homeLd(locale: Locale, astroSite: URL | undefined) {
	const site = requireSite(astroSite);
	const { settings, person } = await loadPersonNode(locale, site);
	return graph(websiteNode(settings, site), person);
}

/** About: a ProfilePage whose main entity is the full Person. */
export async function aboutLd(locale: Locale, astroSite: URL | undefined) {
	const site = requireSite(astroSite);
	const { person } = await loadPersonNode(locale, site);
	const url = new URL(localePath('/about', locale), site).href;
	return graph(profilePageNode(url, locale, site), person);
}

type DetailInput = {
	locale: Locale;
	site: URL | undefined;
	/** Locale-free path, e.g. "/projects/foo". */
	path: string;
	/** Site-relative social card, used when there is no cover. */
	ogImage: string;
	title: string;
	description?: string | null;
	cover: Pick<ImageSource, 'asset'> | null | undefined;
	author: string;
	dateModified?: string | null;
	keywords?: readonly string[];
};

function detail<T extends DetailInput>(input: T, section: 'projects' | 'blog') {
	const { locale } = input;
	const site = requireSite(input.site);
	const ui = getUi(locale);
	const url = new URL(localePath(input.path, locale), site).href;
	const work = {
		...input,
		site,
		url,
		image: input.cover ? imageUrl(input.cover, COVER_WIDTH) : new URL(input.ogImage, site).href,
	};
	const breadcrumb = breadcrumbNode([
		{ name: ui.nav.home, url: new URL(localePath('/', locale), site).href },
		{ name: ui.nav[section], url: new URL(localePath(`/${section}`, locale), site).href },
		{ name: input.title, url },
	]);
	return { work, breadcrumb };
}

/** A project case study with its breadcrumb. */
export function projectLd(input: DetailInput & { year: number | null }) {
	const { work, breadcrumb } = detail(input, 'projects');
	return graph(creativeWorkNode(work), breadcrumb);
}

/** A blog post with its breadcrumb. */
export function postLd(input: DetailInput & { datePublished: string }) {
	const { work, breadcrumb } = detail(input, 'blog');
	return graph(blogPostingNode(work), breadcrumb);
}
