import { snakeLength, snakeRoute } from '../lib/githubSnake.ts';
import { MEDIA, motionAllowed } from './reduced.ts';

/** Time per cell, and the rest before the cells come back and before the next run. */
const STEP_MS = 80;
const REST_MS = 1500;
/** The first step waits for the entrance wave (githubWave.ts) to finish. */
const START_MS = 1800;

/**
 * A snake eats the filled cells of the contribution grid, then the grid refills and it starts again.
 * There is no GSAP tween: a `setTimeout` chain only moves `data-snake` and `data-eaten` between cells,
 * and global.css paints them. It runs while the grid is on screen and the pause button is not pressed.
 */
export function initGithubSnake(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		const grid = document.querySelector<HTMLElement>('[data-github-grid]');
		const button = document.querySelector<HTMLButtonElement>('[data-github-snake-toggle]');
		if (!grid || !button) return;

		const cells = Array.from(grid.children) as HTMLElement[];
		const levels = cells.map((cell) => Number(cell.dataset.level));
		const route = snakeRoute(levels);
		if (route.length === 0) return;

		let step = 0;
		let eaten = 0;
		const body: number[] = []; // Cell indices, head first.
		let delay = START_MS;
		let timer: number | undefined;
		let visible = false;
		let paused = false;

		const dropTail = () => {
			const tail = body.pop()!;
			// The snake can cross itself, so the same cell may still hold another segment.
			if (!body.includes(tail)) delete cells[tail]!.dataset.snake;
		};

		const tick = () => {
			if (step < route.length) {
				const next = route[step++]!;
				const cell = cells[next]!;
				body.unshift(next);
				if (levels[next]! > 0 && !cell.hasAttribute('data-eaten')) {
					cell.dataset.eaten = '';
					eaten++;
				}
				while (body.length > snakeLength(eaten)) dropTail();
				cell.dataset.snake = 'head';
				if (body.length > 1) cells[body[1]!]!.dataset.snake = 'body';
				delay = STEP_MS;
			} else if (body.length > 0) {
				// Everything is eaten: the snake shrinks away.
				dropTail();
				delay = body.length === 0 ? REST_MS : STEP_MS;
			} else {
				for (const cell of cells) delete cell.dataset.eaten;
				step = 0;
				eaten = 0;
				delay = REST_MS;
			}
		};

		// Starts or stops the loop. Each timeout schedules the next one, so clearing it stops the snake.
		const sync = () => {
			if (visible && !paused && !document.hidden) {
				timer ??= window.setTimeout(() => {
					timer = undefined;
					tick();
					sync();
				}, delay);
			} else {
				clearTimeout(timer);
				timer = undefined;
			}
		};

		const renderToggle = () => {
			button.setAttribute(
				'aria-label',
				(paused ? button.dataset.labelPlay : button.dataset.labelPause)!,
			);
			button.querySelector<HTMLElement>('[data-icon="pause"]')!.hidden = paused;
			button.querySelector<HTMLElement>('[data-icon="play"]')!.hidden = !paused;
		};

		const observer = new IntersectionObserver(
			(entries) => {
				visible = entries.at(-1)!.isIntersecting;
				sync();
			},
			{ rootMargin: '0px 0px -15% 0px' },
		);
		observer.observe(grid);

		const listeners = new AbortController();
		const { signal } = listeners;
		document.addEventListener('visibilitychange', sync, { signal });
		button.addEventListener(
			'click',
			() => {
				paused = !paused;
				renderToggle();
				sync();
			},
			{ signal },
		);
		button.hidden = false;

		// gsap calls this when the matchMedia is reverted: on page swap and on the motion preference toggle.
		return () => {
			clearTimeout(timer);
			observer.disconnect();
			listeners.abort();
			for (const cell of cells) {
				delete cell.dataset.snake;
				delete cell.dataset.eaten;
			}
			paused = false;
			renderToggle();
			button.hidden = true;
		};
	});
}
