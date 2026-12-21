/** Number of pages for `total` items, never less than 1. */
export function pageCount(total: number, size: number): number {
	return Math.max(1, Math.ceil(total / size));
}

/** Half-open item index range `[start, end)` of a 1-based page. */
export function pageBounds(page: number, size: number): [start: number, end: number] {
	return [(page - 1) * size, page * size];
}
