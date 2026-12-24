import { activeHoliday, isHoliday, localDay, type Holiday } from '../lib/holiday.ts';

/**
 * Holiday for the visitor's local date. `?holiday=<value>` previews one on any date.
 * The browser decides, not the build, so a holiday starts and ends on time between daily builds.
 */
export function currentHoliday(): Holiday | null {
	const preview = new URLSearchParams(window.location.search).get('holiday');
	if (isHoliday(preview)) return preview;
	const periods = document.documentElement.dataset.holidays;
	return periods ? activeHoliday(JSON.parse(periods), localDay(new Date())) : null;
}
