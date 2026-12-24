/** Number of pages for `total` items, never less than 1. */
export function pageCount(total: number, size: number): number {
	return Math.max(1, Math.ceil(total / size));
}

/** Half-open item index range `[start, end)` of a 1-based page. */
export function pageBounds(page: number, size: number): [start: number, end: number] {
	return [(page - 1) * size, page * size];
}

/** Two-digit page number for the pager counter, e.g. `02`. */
export function padPage(page: number): string {
	return String(page).padStart(2, '0');
}

/** Items per page on the blog and project lists. */
export const LIST_PAGE_SIZE = 12;

/** Items of a 1-based page. */
export function pageItems<T>(items: readonly T[], page: number, size = LIST_PAGE_SIZE): T[] {
	const [start, end] = pageBounds(page, size);
	return items.slice(start, end);
}

/** Page numbers 2..N for getStaticPaths. Empty when everything fits on page 1. */
export function extraPages(total: number, size = LIST_PAGE_SIZE): number[] {
	return Array.from({ length: pageCount(total, size) - 1 }, (_, i) => i + 2);
}

/** Locale-free path of a list page: page 1 is the base path itself. */
export function pagePath(base: string, page: number): string {
	return page <= 1 ? base : `${base}/page/${page}`;
}

/** Title for pages 2..N, so each page has a distinct <title>. `pattern` is `ui.pagination.page`. */
export function pagedTitle(title: string, pattern: string, page: number, total: number): string {
	return `${title} · ${pattern.replace('{page}', String(page)).replace('{total}', String(total))}`;
}
