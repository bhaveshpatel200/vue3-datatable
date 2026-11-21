import { describe, expect, it } from 'vitest';
import { applySorting, sameSorting, sanitizeSorting, toggleSorting } from '.';
import type { SortableColumn } from '.';

const columns: SortableColumn[] = [
    { field: 'name', type: 'text' },
    { field: 'age', type: 'number' },
    { field: 'dob', type: 'date' },
    { field: 'active', type: 'boolean' },
];

const pick = <T extends Record<string, unknown>>(rows: readonly T[], field: keyof T): unknown[] => rows.map((row) => row[field]);

describe('toggleSorting (v3 behavior)', () => {
    it('sorts a new column ascending', () => {
        expect(toggleSorting([], 'name')).toEqual([{ field: 'name', direction: 'asc' }]);
        expect(toggleSorting([{ field: 'age', direction: 'desc' }], 'name')).toEqual([{ field: 'name', direction: 'asc' }]);
    });

    it('flips ascending to descending and back', () => {
        expect(toggleSorting([{ field: 'name', direction: 'asc' }], 'name')).toEqual([{ field: 'name', direction: 'desc' }]);
        expect(toggleSorting([{ field: 'name', direction: 'desc' }], 'name')).toEqual([{ field: 'name', direction: 'asc' }]);
    });
});

describe('applySorting', () => {
    it('sorts text case-insensitively and leaves the input untouched', () => {
        const rows = [{ name: 'bob' }, { name: 'Alice' }, { name: 'carl' }];
        const sorted = applySorting(rows, columns, [{ field: 'name', direction: 'asc' }]);
        expect(pick(sorted, 'name')).toEqual(['Alice', 'bob', 'carl']);
        expect(pick(rows, 'name')).toEqual(['bob', 'Alice', 'carl']);
    });

    it('sorts numbers numerically, including negatives', () => {
        const rows = [{ age: 10 }, { age: -5 }, { age: 3 }, { age: null }];
        expect(pick(applySorting(rows, columns, [{ field: 'age', direction: 'asc' }]), 'age')).toEqual([null, -5, 3, 10]);
        expect(pick(applySorting(rows, columns, [{ field: 'age', direction: 'desc' }]), 'age')).toEqual([10, 3, -5, null]);
    });

    it('sorts dates and booleans', () => {
        expect(pick(applySorting([{ dob: '2001-01-02' }, { dob: '1999-12-31' }], columns, [{ field: 'dob', direction: 'asc' }]), 'dob')).toEqual(['1999-12-31', '2001-01-02']);
        expect(pick(applySorting([{ active: true }, { active: false }], columns, [{ field: 'active', direction: 'asc' }]), 'active')).toEqual([false, true]);
    });

    it('breaks ties with later sort keys and keeps equal rows stable', () => {
        const rows = [
            { name: 'b', age: 2 },
            { name: 'a', age: 2 },
            { name: 'c', age: 1 },
        ];
        const sorted = applySorting(rows, columns, [
            { field: 'age', direction: 'asc' },
            { field: 'name', direction: 'asc' },
        ]);
        expect(pick(sorted, 'name')).toEqual(['c', 'a', 'b']);
    });

    it('returns the input when no sort key matches a column', () => {
        const rows = [{ name: 'a' }];
        expect(applySorting(rows, columns, [{ field: 'ghost', direction: 'asc' }])).toBe(rows);
    });
});

describe('sanitizeSorting', () => {
    it('drops unknown fields, duplicates and bad directions', () => {
        const input = [{ field: 'name', direction: 'desc' }, { field: 'name', direction: 'asc' }, { field: 'ghost', direction: 'asc' }, { field: 'age', direction: 'sideways' }, 'nonsense'];
        expect(sanitizeSorting(input, columns)).toEqual([{ field: 'name', direction: 'desc' }]);
        expect(sanitizeSorting('nope', columns)).toEqual([]);
    });

    it('compares sortings', () => {
        expect(sameSorting([{ field: 'a', direction: 'asc' }], [{ field: 'a', direction: 'asc' }])).toBe(true);
        expect(sameSorting([{ field: 'a', direction: 'asc' }], [{ field: 'a', direction: 'desc' }])).toBe(false);
    });
});
