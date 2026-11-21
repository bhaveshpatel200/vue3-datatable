import { describe, expect, it } from 'vitest';
import { getPagination, paginate, pageWindow, sanitizePagination } from '.';

describe('pageWindow (the v3 algorithm)', () => {
    it.each([
        [1, 10, 5, [1, 2, 3, 4, 5]],
        [5, 10, 5, [3, 4, 5, 6, 7]],
        [10, 10, 5, [6, 7, 8, 9, 10]],
        [9, 10, 5, [6, 7, 8, 9, 10]],
        [2, 3, 5, [1, 2, 3]],
        [4, 10, 4, [2, 3, 4, 5]],
        [1, 1, 5, [1]],
    ])('page %i of %i, window %i', (page, maxPage, count, expected) => {
        expect(pageWindow(page, maxPage, count)).toEqual(expected);
    });
});

describe('getPagination', () => {
    const base = { total: 95, page: 1, pageSize: 10, windowSize: 5, enabled: true };

    it('describes the first page', () => {
        expect(getPagination(base)).toEqual({ page: 1, pageSize: 10, maxPage: 10, start: 1, end: 10, pages: [1, 2, 3, 4, 5] });
    });

    it('describes a partial last page', () => {
        expect(getPagination({ ...base, page: 10 })).toMatchObject({ page: 10, start: 91, end: 95 });
    });

    it('clamps pages that are out of range', () => {
        expect(getPagination({ ...base, page: 99 }).page).toBe(10);
        expect(getPagination({ ...base, page: -3 }).page).toBe(1);
        expect(getPagination({ ...base, page: Number.NaN }).page).toBe(1);
    });

    it('shows 0 to 0 for an empty table, as v3 did', () => {
        expect(getPagination({ ...base, total: 0 })).toMatchObject({ page: 1, maxPage: 1, start: 0, end: 0 });
    });

    it('puts everything on one page when pagination is off', () => {
        expect(getPagination({ ...base, enabled: false })).toMatchObject({ page: 1, pageSize: 95, maxPage: 1, start: 1, end: 95 });
    });
});

describe('paginate', () => {
    const rows = Array.from({ length: 25 }, (_, index) => index + 1);

    it('slices the current page', () => {
        expect(paginate(rows, getPagination({ total: 25, page: 3, pageSize: 10, windowSize: 5, enabled: true }))).toEqual([21, 22, 23, 24, 25]);
    });

    it('returns the same array when everything fits on page 1', () => {
        expect(paginate(rows, getPagination({ total: 25, page: 1, pageSize: 50, windowSize: 5, enabled: true }))).toBe(rows);
    });
});

describe('sanitizePagination', () => {
    it('keeps valid values and replaces invalid ones', () => {
        expect(sanitizePagination({ page: 3, pageSize: 20 })).toEqual({ page: 3, pageSize: 20 });
        expect(sanitizePagination({ page: 0, pageSize: 1e9 })).toEqual({ page: 1, pageSize: 10 });
        expect(sanitizePagination({ page: '2', pageSize: 2.5 })).toEqual({ page: 1, pageSize: 10 });
        expect(sanitizePagination(null)).toEqual({ page: 1, pageSize: 10 });
    });
});
