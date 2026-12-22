import ScrollTrigger from 'gsap/ScrollTrigger';
import { padPage, pageBounds, pageCount } from '../lib/pagination.ts';

/**
 * Enhances a list section whose rows open details in a native `<dialog>` and can be paginated.
 * `name` prefixes every data attribute (`data-{name}-list`, `-item`, `-open`, `-detail`, `-dialog`,
 * `-close`, `-scroll`, `-pager`, `-page`, `-prev`, `-next`, `-status`). Used for `experience` and
 * `achievement`.
 *
 * Without JavaScript every row is visible. With it: a click on a row opens the dialog with that row's
 * details, and lists with `data-page-size` show one page of rows at a time behind a Previous/Next pager.
 * The returned teardown aborts the listeners, so ClientRouter navigation removes them.
 */
export function initPagedDialog(name: string): () => void {
	const controller = new AbortController();
	const { signal } = controller;
	const dialogSelector = `[data-${name}-dialog]`;
	let opener: HTMLElement | null = null;

	let current = 0;

	const articlesOf = (dialog: HTMLDialogElement) => [
		...dialog.querySelectorAll<HTMLElement>(`[data-${name}-detail]`),
	];

	// Shows one detail article and syncs the label, counter, step buttons and scroll position.
	const showDetail = (dialog: HTMLDialogElement, index: number) => {
		const articles = articlesOf(dialog);
		articles.forEach((article, i) => {
			article.hidden = i !== index;
		});
		const id = articles[index]?.getAttribute(`data-${name}-detail`);
		dialog.setAttribute('aria-labelledby', `${name}-title-${id}`);
		const scroller = dialog.querySelector<HTMLElement>(`[data-${name}-scroll]`);
		if (scroller) scroller.scrollTop = 0;
		const count = dialog.querySelector<HTMLElement>(`[data-${name}-count]`);
		if (count) {
			count.textContent = (count.dataset.template ?? '')
				.replace('{current}', String(index + 1))
				.replace('{total}', String(articles.length));
		}
		const prev = dialog.querySelector<HTMLButtonElement>(`[data-${name}-step="prev"]`);
		const next = dialog.querySelector<HTMLButtonElement>(`[data-${name}-step="next"]`);
		if (prev) prev.disabled = index === 0;
		if (next) next.disabled = index === articles.length - 1;
		current = index;
		// Focus returns to the shown item's row on close, unless that row is on a hidden list page.
		const row = document.querySelector<HTMLElement>(`[data-${name}-open="${id}"]`);
		if (row && !row.closest('[hidden]')) opener = row;
	};

	const openDetails = (button: HTMLElement, dialog: HTMLDialogElement) => {
		const id = button.getAttribute(`data-${name}-open`);
		const index = articlesOf(dialog).findIndex(
			(article) => article.getAttribute(`data-${name}-detail`) === id,
		);
		opener = button;
		showDetail(dialog, Math.max(index, 0));
		dialog.showModal();
	};

	document.addEventListener(
		'click',
		(event) => {
			const target = event.target instanceof Element ? event.target : null;
			const dialog = document.querySelector<HTMLDialogElement>(dialogSelector);
			if (!dialog) return;
			if (dialog.open) {
				const step = target?.closest<HTMLButtonElement>(`[data-${name}-step]`);
				if (step) {
					const forward = step.getAttribute(`data-${name}-step`) === 'next';
					showDetail(dialog, current + (forward ? 1 : -1));
					// The clicked button may have just become disabled; move focus so it is never lost.
					if (step.disabled) {
						dialog
							.querySelector<HTMLButtonElement>(
								`[data-${name}-step="${forward ? 'prev' : 'next'}"]`,
							)
							?.focus();
					}
					return;
				}
				// A click on the <dialog> element itself lands on the backdrop, not on its content.
				if (event.target === dialog || target?.closest(`[data-${name}-close]`)) dialog.close();
				return;
			}
			// Links inside a row keep their own behavior instead of opening the dialog.
			if (target?.closest('a')) return;
			const button = target
				?.closest(`[data-${name}-item]`)
				?.querySelector<HTMLElement>(`[data-${name}-open]`);
			if (button) openDetails(button, dialog);
		},
		{ signal },
	);

	document.addEventListener(
		'close',
		(event) => {
			const target = event.target;
			if (target instanceof HTMLDialogElement && target.matches(dialogSelector)) {
				target.removeAttribute('aria-labelledby');
				opener?.focus();
				opener = null;
			}
		},
		{ capture: true, signal },
	);

	document.querySelectorAll<HTMLElement>(`[data-${name}-list][data-page-size]`).forEach((list) => {
		const size = Number(list.dataset.pageSize);
		const rows = [...list.querySelectorAll<HTMLElement>(`:scope > [data-${name}-item]`)];
		const pages = pageCount(rows.length, size);
		const pager = list.closest('section')?.querySelector<HTMLElement>(`[data-${name}-pager]`);
		const prev = pager?.querySelector<HTMLButtonElement>(`[data-${name}-prev]`);
		const next = pager?.querySelector<HTMLButtonElement>(`[data-${name}-next]`);
		const status = pager?.querySelector<HTMLElement>(`[data-${name}-status]`);
		const number = pager?.querySelector<HTMLElement>(`[data-${name}-page]`);
		if (pages < 2 || !pager || !prev || !next || !status || !number) return;

		let page = 1;
		const show = (value: number) => {
			page = value;
			const [start, end] = pageBounds(page, size);
			rows.forEach((row, i) => {
				row.hidden = i < start || i >= end;
			});
			number.textContent = padPage(page);
			status.textContent = (status.dataset.template ?? '')
				.replace('{page}', String(page))
				.replace('{total}', String(pages));
			prev.disabled = page === 1;
			next.disabled = page === pages;
		};

		pager.hidden = false;
		show(1);
		const go = (step: number, clicked: HTMLButtonElement, other: HTMLButtonElement) => {
			show(page + step);
			// Hidden rows have no size, so the section height and later triggers' positions are stale.
			ScrollTrigger.refresh();
			// The clicked button may have just become disabled; move focus so it is never lost.
			if (clicked.disabled) other.focus();
		};
		prev.addEventListener('click', () => go(-1, prev, next), { signal });
		next.addEventListener('click', () => go(1, next, prev), { signal });
	});

	return () => controller.abort();
}
