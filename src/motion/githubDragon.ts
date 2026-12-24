import { dragonPaths, type Point } from '../lib/dragonShape.ts';
import { dragonSteps } from '../lib/githubDragon.ts';
import { MEDIA, motionAllowed } from './reduced.ts';

/** Time per cell, and the rest before the cells come back and before the next run. */
const STEP_MS = 160;
const REST_MS = 1500;
/** The first step waits for the entrance wave (githubWave.ts) to finish. */
const START_MS = 1800;

/**
 * A dragon eats the filled cells of the contribution grid, then the grid refills and it starts again.
 * There is no GSAP tween: a `setTimeout` chain marks cells with `data-eaten` and redraws the dragon, two
 * SVG paths along the cell centres. It runs while the grid is on screen and the pause button is not pressed.
 */
export function initGithubDragon(mm: gsap.MatchMedia): void {
	mm.add({ full: MEDIA.full }, (c) => {
		if (!c.conditions?.full || !motionAllowed()) return;

		const grid = document.querySelector<HTMLElement>('[data-github-grid]');
		const button = document.querySelector<HTMLButtonElement>('[data-github-dragon-toggle]');
		const trunk = document.querySelector<SVGPathElement>('[data-github-dragon] [data-body]');
		const head = document.querySelector<SVGPathElement>('[data-github-dragon] [data-head]');
		if (!grid || !button || !trunk || !head) return;

		const cells = Array.from(grid.children) as HTMLElement[];
		const levels = cells.map((cell) => Number(cell.dataset.level));
		if (!levels.some((level) => level > 0)) return;

		let steps = dragonSteps(levels);
		const body: number[] = []; // Cell indices, head first.
		let delay = START_MS;
		let timer: number | undefined;
		let visible = false;
		let paused = false;

		// Positions are read on each draw because the cells scale with the container. `offset*` is relative to
		// the scroll container (same origin as the SVG) and ignores the transforms of the entrance wave.
		const draw = () => {
			const points = body.map((i): Point => {
				const cell = cells[i]!;
				return [cell.offsetLeft + cell.offsetWidth / 2, cell.offsetTop + cell.offsetHeight / 2];
			});
			const size = cells[0]!.offsetWidth;
			const paths = dragonPaths(points, size);
			trunk.setAttribute('d', paths.body);
			head.setAttribute('d', paths.head);
			trunk.parentElement!.setAttribute('stroke-width', String(size * 0.12));
		};

		const tick = () => {
			const { value } = steps.next();
			if (value) {
				const next = value.cell;
				body.unshift(next);
				if (levels[next]! > 0) cells[next]!.dataset.eaten = '';
				while (body.length > value.length) body.pop();
				delay = STEP_MS;
			} else if (body.length > 0) {
				// Everything is eaten: the dragon shrinks away.
				body.pop();
				delay = body.length === 0 ? REST_MS : STEP_MS;
			} else {
				for (const cell of cells) delete cell.dataset.eaten;
				steps = dragonSteps(levels);
				delay = REST_MS;
			}
			draw();
		};

		// Starts or stops the loop. Each timeout schedules the next one, so clearing it stops the dragon.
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
		// Keeps a paused dragon on its cells when the grid is resized.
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
