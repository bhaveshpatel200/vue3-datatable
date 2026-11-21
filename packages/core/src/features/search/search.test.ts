import { describe, expect, it } from 'vitest';
import { applySearch, sanitizeSearch } from '.';
import type { SearchableColumn } from '.';

const columns: SearchableColumn[] = [
    { field: 'name', searchable: true, hidden: false },
    { field: 'email', searchable: false, hidden: false },
    { field: 'city', searchable: true, hidden: true },
    { field: 'age', searchable: true, hidden: false },
];
const rows = [
    { name: 'John', email: 'john@example.com', city: 'London', age: 28 },
    { name: 'Jane', email: 'jane@example.com', city: 'Paris', age: 34 },
];

describe('applySearch', () => {
    it('returns the same array for an empty search', () => {
        expect(applySearch(rows, columns, '')).toBe(rows);
    });

    it('matches visible, searchable columns case-insensitively', () => {
        expect(applySearch(rows, columns, 'JAN')).toEqual([rows[1]]);
        expect(applySearch(rows, columns, '34')).toEqual([rows[1]]);
    });

    it('skips columns that are hidden or not searchable (v3 behavior)', () => {
        expect(applySearch(rows, columns, 'example.com')).toEqual([]);
        expect(applySearch(rows, columns, 'london')).toEqual([]);
    });

    it('treats regular-expression characters as plain text', () => {
        expect(applySearch([{ name: 'a.c' }, { name: 'abc' }], columns, 'a.c')).toEqual([{ name: 'a.c' }]);
        expect(() => applySearch(rows, columns, '(((((')).not.toThrow();
    });
});

describe('sanitizeSearch', () => {
    it('accepts strings and cuts long ones', () => {
        expect(sanitizeSearch('jo')).toBe('jo');
        expect(sanitizeSearch('x'.repeat(2000))).toHaveLength(1000);
        expect(sanitizeSearch(42)).toBe('');
    });
});
