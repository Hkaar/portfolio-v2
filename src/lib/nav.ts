import { localePath, type Locale, type Ui } from './i18n/index.ts';

/** Locale-free routes. Keys index `ui.nav` for labels. */
export const NAV = [
	{ key: 'home', path: '/' },
	{ key: 'projects', path: '/projects' },
	{ key: 'about', path: '/about' },
	{ key: 'blog', path: '/blog' },
	{ key: 'contact', path: '/contact' },
	{ key: 'resume', path: '/resume' },
] as const;

export function navLinks(locale: Locale, ui: Ui, currentPath: string) {
	return NAV.map((item) => ({
		key: item.key,
		label: ui.nav[item.key],
		href: localePath(item.path, locale),
		current: item.path === currentPath,
	}));
}
