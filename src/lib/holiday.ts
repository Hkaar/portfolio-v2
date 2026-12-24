/** Holiday dates (no DOM and no Sanity import: the Studio schema uses this file too). */

/** Holidays that change the dot effects. The Studio list and the shapes both use these values. */
export const HOLIDAYS = [
	{ title: 'New Year (firework)', value: 'new-year' },
	{ title: 'Independence Day (flag)', value: 'independence-day' },
	{ title: 'Eid al-Fitr (crescent and star)', value: 'eid' },
	{ title: 'Christmas (tree)', value: 'christmas' },
	{ title: 'Halloween (pumpkin)', value: 'halloween' },
] as const;

export type Holiday = (typeof HOLIDAYS)[number]['value'];
/** Dates are YYYY-MM-DD, so they compare as strings. */
export type HolidayPeriod = { holiday: Holiday; startDate: string; endDate: string };

export function isHoliday(value: unknown): value is Holiday {
	return HOLIDAYS.some((holiday) => holiday.value === value);
}

/** Drops entries with a missing or unknown field. Null and undefined give []. */
export function toPeriods(
	raw: { holiday?: string; startDate?: string; endDate?: string }[] | null | undefined,
): HolidayPeriod[] {
	return (raw ?? []).flatMap(({ holiday, startDate, endDate }) =>
		isHoliday(holiday) && startDate && endDate ? [{ holiday, startDate, endDate }] : [],
	);
}

/** YYYY-MM-DD in the local time zone of `date`. */
export function localDay(date: Date): string {
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${date.getFullYear()}-${month}-${day}`;
}

/** First period in list order that contains `day`. Both ends are included. Null when none does. */
export function activeHoliday(periods: HolidayPeriod[], day: string): Holiday | null {
	return (
		periods.find(({ startDate, endDate }) => startDate <= day && day <= endDate)?.holiday ?? null
	);
}
