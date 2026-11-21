import { EMPTY_LAYOUT, resolveColumns, sanitizeColumnLayout } from '../features/columns';
import type { ColumnDef } from '../features/columns';
import { sanitizeFilters } from '../features/filtering';
import { sanitizePagination } from '../features/pagination';
import { sanitizeSearch } from '../features/search';
import { sanitizeSelection } from '../features/selection';
import { sanitizeSorting } from '../features/sorting';
import { isRecord } from '../kernel';
import type { DataTableQuery, DataTableState } from './types';

/**
 * Builds a valid state from untrusted input: saved state, URL parameters or props. Unknown or invalid
 * parts fall back to their defaults.
 */
export function sanitizeState<TRow extends object>(input: unknown, defs: readonly ColumnDef<TRow>[]): DataTableState {
    const source: Record<string, unknown> = isRecord(input) ? input : {};
    const columns = resolveColumns(defs, EMPTY_LAYOUT);
    return {
        pagination: sanitizePagination(source.pagination),
        sorting: sanitizeSorting(source.sorting, columns),
        columnFilters: sanitizeFilters(source.columnFilters, columns),
        search: sanitizeSearch(source.search),
        selection: sanitizeSelection(source.selection),
        columns: sanitizeColumnLayout(source.columns, new Set(columns.map((column) => column.field))),
    };
}

export function toQuery(state: DataTableState): DataTableQuery {
    const { page, pageSize } = state.pagination;
    return { page, pageSize, offset: (page - 1) * pageSize, sorting: state.sorting, columnFilters: state.columnFilters, search: state.search };
}
