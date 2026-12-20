import en from './en.json';
import id from './id.json';

export const LOCALES = ['en', 'id'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

const dictionaries: Record<Locale, typeof en> = { en, id };

export type Ui = typeof en;

/** A CMS `localeString` / `localeText`: a value per locale, English as the fallback. */
export type LocalizedField = { en?: string | null; id?: string | null } | null | undefined;

export function t(field: LocalizedField, locale: Locale): string {
	return field?.[locale] || field?.en || '';
}

/** Same fallback rule for a per-locale array, such as a `localeBlock` of Portable Text. */
export function tBlock<T>(
	field: { en?: readonly T[] | null; id?: readonly T[] | null } | null | undefined,
	locale: Locale,
): readonly T[] {
	const value = field?.[locale];
	return value?.length ? value : (field?.en ?? []);
}

export function getUi(locale: Locale): Ui {
	return dictionaries[locale];
}

/** Replaces `{name}` placeholders in a UI string. */
export function interpolate(template: string, vars: Record<string, string | number>): string {
	return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? `{${key}}`));
}

/** Locale-prefixed path. The default locale has no prefix. */
export function localePath(path: string, locale: Locale): string {
	if (locale === DEFAULT_LOCALE) return path;
	return path === '/' ? `/${locale}/` : `/${locale}${path}`;
}

const PREFIXED = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);
const PREFIX_RE = new RegExp(`^/(${PREFIXED.join('|')})(/.*)?$`);

export function localeFromPath(pathname: string): Locale {
	const match = PREFIX_RE.exec(pathname);
	return match ? (match[1] as Locale) : DEFAULT_LOCALE;
}

/** The path a locale-prefixed pathname would have without its locale prefix. */
export function stripLocale(pathname: string): string {
	const match = PREFIX_RE.exec(pathname);
	return match ? (match[2] ?? '/') : pathname;
}

/**
 * `hreflang` links for a page. `paths` holds the locale-free path per locale, which differs
 * on detail pages whose slug is localized. The default locale is also `x-default`.
 */
export function alternates(
	paths: Record<Locale, string>,
	site: URL,
): { hreflang: string; href: string }[] {
	const href = (locale: Locale) => new URL(localePath(paths[locale], locale), site).href;
	return [
		...LOCALES.map((locale) => ({ hreflang: locale, href: href(locale) })),
		{ hreflang: 'x-default', href: href(DEFAULT_LOCALE) },
	];
}
