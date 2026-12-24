import { describe, expect, it } from 'vitest';
import { activeHoliday, localDay, toPeriods, type HolidayPeriod } from '../src/lib/holiday.ts';

const christmas: HolidayPeriod = {
	holiday: 'christmas',
	startDate: '2026-12-20',
	endDate: '2026-12-26',
};
const newYear: HolidayPeriod = {
	holiday: 'new-year',
	startDate: '2026-12-31',
	endDate: '2027-01-02',
};

describe('activeHoliday', () => {
	it.each([
		['2026-12-19', null],
		['2026-12-20', 'christmas'],
		['2026-12-26', 'christmas'],
		['2026-12-27', null],
		['2027-01-01', 'new-year'],
	])('on %s gives %s', (day, expected) => {
		expect(activeHoliday([christmas, newYear], day)).toBe(expected);
	});

	it('uses the first of two overlapping periods', () => {
		const overlap: HolidayPeriod = { ...christmas, holiday: 'eid' };
		expect(activeHoliday([overlap, christmas], '2026-12-25')).toBe('eid');
		expect(activeHoliday([christmas, overlap], '2026-12-25')).toBe('christmas');
	});
});

describe('toPeriods', () => {
	it('gives an empty list for no data', () => {
		expect(toPeriods(null)).toEqual([]);
	});

	it('drops incomplete and unknown entries', () => {
		expect(
			toPeriods([
				{ holiday: 'eid', startDate: '2026-03-20' },
				{ ...christmas, holiday: 'easter' },
				christmas,
			]),
		).toEqual([christmas]);
	});
});

describe('localDay', () => {
	it('uses the local date, not the UTC date', () => {
		expect(localDay(new Date(2027, 0, 1, 0, 30))).toBe('2027-01-01');
	});
});
