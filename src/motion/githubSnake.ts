import { snakeLength, snakeRoute } from '../lib/githubSnake.ts';
import { MEDIA, motionAllowed } from './reduced.ts';

/** Time per cell, and the rest before the cells come back and before the next run. */
const STEP_MS = 80;
const REST_MS = 1500;
/** The first step waits for the entrance wave (githubWave.ts) to finish. */
const START_MS = 1800;

/**
 * A snake eats the filled cells of the contribution grid, then the grid refills and it starts again.
 * There is no GSAP tween: a `setTimeout` chain marks cells with `data-eaten` and redraws the snake, one SVG
 * line through the cell centres. It runs while the grid is on screen and the pause button is not pressed.
 */
export function initGithubSnake(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		const grid = document.querySelector<HTMLElement>('[data-github-grid]');
		const button = document.querySelector<HTMLButtonElement>('[data-github-snake-toggle]');
		const line = document.querySelector<SVGPolylineElement>('[data-github-snake] polyline');
		const head = document.querySelector<SVGCircleElement>('[data-github-snake] circle');
		if (!grid || !button || !line || !head) return;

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

		// Positions are read on each draw because the cells scale with the container. `offset*` is relative to
		// the scroll container (same origin as the SVG) and ignores the transforms of the entrance wave.
		const draw = () => {
			const points = body.map((i) => {
				const cell = cells[i]!;
				return `${cell.offsetLeft + cell.offsetWidth / 2},${cell.offsetTop + cell.offsetHeight / 2}`;
			});
			// A line needs two points: repeating a single one still paints its round cap.
			if (points.length === 1) points.push(points[0]!);
			line.setAttribute('points', points.join(' '));

			const size = cells[0]!.offsetWidth;
			const [x, y] = points[0]?.split(',') ?? ['0', '0'];
			line.setAttribute('stroke-width', String(size * 0.6));
			head.setAttribute('cx', x!);
			head.setAttribute('cy', y!);
			head.setAttribute('r', String(points.length ? size * 0.45 : 0));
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
				while (body.length > snakeLength(eaten)) body.pop();
				delay = STEP_MS;
			} else if (body.length > 0) {
				// Everything is eaten: the snake shrinks away.
				body.pop();
				delay = body.length === 0 ? REST_MS : STEP_MS;
			} else {
				for (const cell of cells) delete cell.dataset.eaten;
				step = 0;
				eaten = 0;
				delay = REST_MS;
			}
			draw();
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
		// Keeps a paused snake on its cells when the grid is resized.
		const resizer = new ResizeObserver(draw);
		resizer.observe(grid);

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
			resizer.disconnect();
			listeners.abort();
			for (const cell of cells) delete cell.dataset.eaten;
			body.length = 0;
			draw();
			paused = false;
			renderToggle();
			button.hidden = true;
		};
	});
}
