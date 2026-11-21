import { describe, expect, it } from 'vitest';
import { getSelectAllState, sameIds, sanitizeSelection, selectPage, toggleSelected } from '.';

describe('getSelectAllState: three states, never boolean-only', () => {
    it('is false when nothing on the page is selected', () => {
        expect(getSelectAllState([1, 2, 3], [])).toBe(false);
        expect(getSelectAllState([1, 2, 3], [9])).toBe(false);
        expect(getSelectAllState([], [1])).toBe(false);
    });

    it('is null when some rows on the page are selected', () => {
        expect(getSelectAllState([1, 2, 3], [2])).toBeNull();
    });

    it('is true when every row on the page is selected', () => {
        expect(getSelectAllState([1, 2, 3], [3, 1, 2, 9])).toBe(true);
    });
});

describe('selection updates', () => {
    it('toggles one id', () => {
        expect(toggleSelected([1, 2], 2)).toEqual([1]);
        expect(toggleSelected([1], 'a')).toEqual([1, 'a']);
    });

    it('selects only the page by default (v3 behavior)', () => {
        expect(selectPage([9], [1, 2], true, false)).toEqual([1, 2]);
        expect(selectPage([1, 2], [1, 2], false, false)).toEqual([]);
    });

    it('keeps other pages when asked', () => {
        expect(selectPage([9], [1, 2], true, true)).toEqual([9, 1, 2]);
        expect(selectPage([9, 1, 2], [1, 2], false, true)).toEqual([9]);
    });

    it('compares id lists', () => {
        expect(sameIds([1, 'a'], [1, 'a'])).toBe(true);
        expect(sameIds([1], [1, 2])).toBe(false);
    });
});

describe('sanitizeSelection', () => {
    it('keeps strings and finite numbers once', () => {
        expect(sanitizeSelection([1, '1', 1, Number.NaN, null, { id: 1 }, 'a'])).toEqual([1, '1', 'a']);
        expect(sanitizeSelection('nope')).toEqual([]);
    });
});
