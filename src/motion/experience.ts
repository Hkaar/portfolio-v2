import ScrollTrigger from 'gsap/ScrollTrigger';
import { pageBounds, pageCount } from '../lib/pagination.ts';

/**
 * Experience section enhancement. Without JavaScript every row and every bullet is visible.
 * With it: a click on a row opens the native `<dialog>` with that row's details, and lists with
 * `data-page-size` show one page of rows at a time behind a Previous/Next pager.
 * The returned teardown aborts the listeners, so ClientRouter navigation removes them.
 */
export function initExperience(): () => void {
	const controller = new AbortController();
	const { signal } = controller;
	let opener: HTMLElement | null = null;

	const openDetails = (button: HTMLElement, dialog: HTMLDialogElement) => {
		const id = button.dataset.experienceOpen;
		dialog.querySelectorAll<HTMLElement>('[data-experience-detail]').forEach((article) => {
			article.hidden = article.dataset.experienceDetail !== id;
		});
		const scroller = dialog.querySelector<HTMLElement>('[data-experience-scroll]');
		if (scroller) scroller.scrollTop = 0;
		dialog.setAttribute('aria-labelledby', `experience-title-${id}`);
		opener = button;
		dialog.showModal();
	};

	document.addEventListener(
		'click',
		(event) => {
			const target = event.target instanceof Element ? event.target : null;
			const dialog = document.querySelector<HTMLDialogElement>('[data-experience-dialog]');
			if (!dialog) return;
			if (dialog.open) {
				// A click on the <dialog> element itself lands on the backdrop, not on its content.
				if (event.target === dialog || target?.closest('[data-experience-close]')) dialog.close();
				return;
			}
			const button = target
				?.closest('[data-experience-item]')
				?.querySelector<HTMLElement>('[data-experience-open]');
			if (button) openDetails(button, dialog);
		},
		{ signal },
	);

	document.addEventListener(
		'close',
		(event) => {
			const target = event.target;
			if (target instanceof HTMLDialogElement && target.matches('[data-experience-dialog]')) {
				target.removeAttribute('aria-labelledby');
				opener?.focus();
				opener = null;
			}
		},
		{ capture: true, signal },
	);

	document
		.querySelectorAll<HTMLElement>('[data-experience-list][data-page-size]')
		.forEach((list) => {
			const size = Number(list.dataset.pageSize);
			const rows = [...list.querySelectorAll<HTMLElement>(':scope > [data-experience-item]')];
			const pages = pageCount(rows.length, size);
			const pager = list.closest('section')?.querySelector<HTMLElement>('[data-experience-pager]');
			const prev = pager?.querySelector<HTMLButtonElement>('[data-experience-prev]');
			const next = pager?.querySelector<HTMLButtonElement>('[data-experience-next]');
			const status = pager?.querySelector<HTMLElement>('[data-experience-status]');
			if (pages < 2 || !pager || !prev || !next || !status) return;

			let page = 1;
			const show = (value: number) => {
				page = value;
				const [start, end] = pageBounds(page, size);
				rows.forEach((row, i) => {
					row.hidden = i < start || i >= end;
				});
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
