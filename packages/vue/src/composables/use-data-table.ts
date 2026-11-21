import { createDataTable } from '@bhplugin/datatable-core';
import type { DataTable, DataTableOptions, DataTableState, PaginationInfo, ResolvedColumn, SelectAllState } from '@bhplugin/datatable-core';
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import type { ComputedRef, MaybeRefOrGetter } from 'vue';

/** Reactive views of a table. Each one updates when the table changes. */
export interface UseDataTableReturn<TRow extends object> {
    /** The table itself: every action (`setPage`, `toggleSort`, …) and read method. */
    readonly table: DataTable<TRow>;
    readonly state: ComputedRef<DataTableState>;
    /** All columns in display order, including hidden ones. */
    readonly columns: ComputedRef<readonly ResolvedColumn<TRow>[]>;
    readonly visibleColumns: ComputedRef<readonly ResolvedColumn<TRow>[]>;
    /** Rows of the current page. */
    readonly rows: ComputedRef<readonly TRow[]>;
    /** Rows after filters, search and sorting, across all pages. */
    readonly filteredRows: ComputedRef<readonly TRow[]>;
    readonly totalRows: ComputedRef<number>;
    readonly pagination: ComputedRef<PaginationInfo>;
    readonly selectAllState: ComputedRef<SelectAllState>;
    /** True while `dataSource` is loading. */
    readonly loading: ComputedRef<boolean>;
}

/**
 * The table logic without any markup, for building your own table. `<BhDataTable>` is built on it.
 * Options can be a plain object, a ref or a getter; changes are applied as they happen.
 */
export function useDataTable<TRow extends object>(options: MaybeRefOrGetter<DataTableOptions<TRow>>): UseDataTableReturn<TRow> {
    const table = createDataTable(toValue(options));
    const version = shallowRef(0);
    const unsubscribe = table.subscribe(() => {
        version.value += 1;
    });
    const track = (): number => version.value;
    const read = <T>(get: () => T): ComputedRef<T> =>
        computed(() => {
            track();
            return get();
        });
    watch(
        () => toValue(options),
        (next) => {
            table.setOptions(next);
        },
    );
    onScopeDispose(() => {
        unsubscribe();
        table.destroy();
    });
    return {
        table,
        state: read(() => table.getState()),
        columns: read(() => table.getColumns()),
        visibleColumns: read(() => table.getVisibleColumns()),
        rows: read(() => table.getPageRows()),
        filteredRows: read(() => table.getFilteredRows()),
        totalRows: read(() => table.getTotalRows()),
        pagination: read(() => table.getPagination()),
        selectAllState: read(() => table.getSelectAllState()),
        loading: read(() => table.isLoading()),
    };
}
