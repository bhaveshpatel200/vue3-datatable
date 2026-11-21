import { getValue, own } from '../../kernel';
import { isFilterActive, matchesFilter } from './conditions';
import type { ColumnFilters, FilterableColumn } from './types';

/** Keeps the rows that pass every active column filter. Returns the input when no filter is active. */
export function applyColumnFilters<TRow extends object>(rows: readonly TRow[], columns: readonly FilterableColumn[], filters: ColumnFilters): readonly TRow[] {
    const active = columns.flatMap((column) => {
        const filter = own(filters, column.field);
        return column.filterable && filter && isFilterActive(filter, column.type) ? [{ column, filter }] : [];
    });
    if (active.length === 0) return rows;
    return rows.filter((row) => active.every(({ column, filter }) => matchesFilter(getValue(row, column.field), filter, column.type)));
}
