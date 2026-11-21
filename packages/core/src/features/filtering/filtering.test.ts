import { describe, expect, it } from 'vitest';
import { applyColumnFilters, conditionsFor, getFilter, isFilterActive, matchesFilter, sanitizeFilters, updateFilter } from '.';
import type { ColumnFilter, FilterableColumn } from '.';

const text = (condition: ColumnFilter['condition'], value?: string): ColumnFilter => ({ condition, value });

describe('text conditions (v3 behavior)', () => {
    it.each([
        ['contains', 'John Doe', 'john', true],
        ['contains', 'John Doe', 'jane', false],
        ['notContains', 'John Doe', 'jane', true],
        ['equals', 'John', 'JOHN', true],
        ['notEquals', 'John', 'john', false],
        ['startsWith', 'John Doe', 'jo', true],
        ['endsWith', 'John Doe', 'DOE', true],
    ] as const)('%s: %s vs %s → %s', (condition, cell, value, expected) => {
        expect(matchesFilter(cell, text(condition, value), 'text')).toBe(expected);
    });

    it('treats null and undefined cells as empty text', () => {
        expect(matchesFilter(null, text('contains', 'a'), 'text')).toBe(false);
        expect(matchesFilter(undefined, text('notContains', 'a'), 'text')).toBe(true);
    });
});

describe('number conditions (v3 behavior)', () => {
    it.each([
        ['equals', 28, '28', true],
        ['notEquals', 28, 30, true],
        ['greaterThan', 28, 20, true],
        ['greaterThanOrEqual', 28, 28, true],
        ['lessThan', 28, 20, false],
        ['lessThanOrEqual', '12.5 kg', 12.5, true],
    ] as const)('%s: %s vs %s → %s', (condition, cell, value, expected) => {
        expect(matchesFilter(cell, { condition, value }, 'number')).toBe(expected);
    });

    it('excludes empty cells from comparisons', () => {
        expect(matchesFilter(null, { condition: 'notEquals', value: 5 }, 'number')).toBe(false);
    });

    it('ignores a filter value that is not a number', () => {
        expect(isFilterActive({ condition: 'equals', value: 'abc' }, 'number')).toBe(false);
    });
});

describe('date conditions', () => {
    it('compares ISO dates as written, without time zone shifts', () => {
        expect(matchesFilter('1997-05-15', { condition: 'equals', value: '1997-05-15' }, 'date')).toBe(true);
        expect(matchesFilter('1997-05-15T23:30:00Z', { condition: 'equals', value: '1997-05-15' }, 'date')).toBe(true);
    });

    it('supports before and after', () => {
        expect(matchesFilter('2024-03-01', { condition: 'greaterThan', value: '2024-02-28' }, 'date')).toBe(true);
        expect(matchesFilter('2024-03-01', { condition: 'lessThan', value: '2024-02-28' }, 'date')).toBe(false);
    });
});

describe('boolean and empty conditions', () => {
    it('matches booleans strictly', () => {
        expect(matchesFilter(true, { condition: 'equals', value: true }, 'boolean')).toBe(true);
        expect(matchesFilter('true', { condition: 'equals', value: true }, 'boolean')).toBe(false);
    });

    it('checks for empty cells in every column type', () => {
        expect(matchesFilter('', { condition: 'isEmpty' }, 'text')).toBe(true);
        expect(matchesFilter(0, { condition: 'isNotEmpty' }, 'number')).toBe(true);
        expect(isFilterActive({ condition: 'isEmpty' }, 'date')).toBe(true);
    });

    it('offers the same conditions per type as v3', () => {
        expect(conditionsFor('date')).toEqual(['none', 'equals', 'notEquals', 'greaterThan', 'lessThan', 'isEmpty', 'isNotEmpty']);
    });
});

describe('updateFilter', () => {
    const name = { field: 'name', type: 'text' } as const;

    it('starts from the default condition', () => {
        expect(getFilter({}, 'name', 'text')).toEqual({ condition: 'contains' });
        expect(getFilter({}, 'age', 'number')).toEqual({ condition: 'equals' });
    });

    it('switches from "none" to the default condition when a value is typed (v3 behavior)', () => {
        const filters = updateFilter({ name: { condition: 'none' } }, name, { value: 'jo' });
        expect(filters.name).toEqual({ condition: 'contains', value: 'jo' });
    });

    it('clears the value when the condition becomes "none"', () => {
        const filters = updateFilter({ name: { condition: 'contains', value: 'jo' } }, name, { condition: 'none' });
        expect(filters.name).toEqual({ condition: 'none' });
    });

    it('returns the same object when nothing changed', () => {
        const filters = { name: { condition: 'contains', value: 'jo' } } as const;
        expect(updateFilter(filters, name, { value: 'jo' })).toBe(filters);
    });

    it('refuses unsafe field names', () => {
        const filters = {};
        expect(updateFilter(filters, { field: '__proto__', type: 'text' }, { value: 'x' })).toBe(filters);
    });
});

describe('applyColumnFilters', () => {
    const columns: FilterableColumn[] = [
        { field: 'name', type: 'text', filterable: true },
        { field: 'address.city', type: 'text', filterable: true },
        { field: 'age', type: 'number', filterable: false },
    ];
    const rows = [
        { name: 'John', age: 28, address: { city: 'New York' } },
        { name: 'Jane', age: 34, address: { city: 'London' } },
    ];

    it('returns the same array when no filter is active', () => {
        expect(applyColumnFilters(rows, columns, { name: { condition: 'contains', value: '' } })).toBe(rows);
    });

    it('filters on nested fields', () => {
        expect(applyColumnFilters(rows, columns, { 'address.city': { condition: 'equals', value: 'london' } })).toEqual([rows[1]]);
    });

    it('skips columns that are not filterable', () => {
        expect(applyColumnFilters(rows, columns, { age: { condition: 'equals', value: 28 } })).toBe(rows);
    });
});

describe('sanitizeFilters', () => {
    const columns: FilterableColumn[] = [
        { field: 'name', type: 'text', filterable: true },
        { field: 'active', type: 'boolean', filterable: true },
    ];

    it('keeps valid filters and drops everything else', () => {
        const filters = sanitizeFilters(
            {
                name: { condition: 'startsWith', value: 'J' },
                active: { condition: 'greaterThan', value: true },
                ghost: { condition: 'contains', value: 'x' },
            },
            columns,
        );
        expect({ ...filters }).toEqual({ name: { condition: 'startsWith', value: 'J' } });
    });

    it('drops values that are objects or too long', () => {
        expect({ ...sanitizeFilters({ name: { condition: 'contains', value: { evil: true } } }, columns) }).toEqual({});
        expect({ ...sanitizeFilters({ name: { condition: 'contains', value: 'x'.repeat(1001) } }, columns) }).toEqual({});
    });
});
