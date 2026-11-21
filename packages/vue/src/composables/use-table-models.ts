import type { ColumnFilters, DataTable, DataTableState, RowId, SortDescriptor } from '@bhplugin/datatable-core';
import { watch } from 'vue';
import type { Ref } from 'vue';

/** The `v-model` values of `<BhDataTable>`. */
export interface TableModels {
    readonly page: Ref<number>;
    readonly pageSize: Ref<number>;
    readonly sorting: Ref<readonly SortDescriptor[]>;
    readonly search: Ref<string>;
    readonly columnFilters: Ref<ColumnFilters>;
    readonly selection: Ref<readonly RowId[]>;
}

/** Marks changes that come from props, so they aren't sent back to the parent as events. */
export interface SyncGuard {
    readonly active: () => boolean;
    run: (apply: () => void) => void;
}

export function createSyncGuard(): SyncGuard {
    let depth = 0;
    return {
        active: () => depth > 0,
        run(apply) {
            depth += 1;
            try {
                apply();
            } finally {
                depth -= 1;
            }
        },
    };
}

const same = (a: unknown, b: unknown): boolean => a === b || JSON.stringify(a) === JSON.stringify(b);

/** The starting state, taken from the `v-model` values. */
export function initialStateFrom(models: TableModels): Partial<DataTableState> {
    return {
        pagination: { page: models.page.value, pageSize: models.pageSize.value },
        sorting: models.sorting.value,
        search: models.search.value,
        columnFilters: models.columnFilters.value,
        selection: models.selection.value,
    };
}

function writeModels(models: TableModels, state: DataTableState): void {
    if (models.page.value !== state.pagination.page) models.page.value = state.pagination.page;
    if (models.pageSize.value !== state.pagination.pageSize) models.pageSize.value = state.pagination.pageSize;
    if (!same(models.sorting.value, state.sorting)) models.sorting.value = state.sorting;
    if (models.search.value !== state.search) models.search.value = state.search;
    if (!same(models.columnFilters.value, state.columnFilters)) models.columnFilters.value = state.columnFilters;
    if (!same(models.selection.value, state.selection)) models.selection.value = state.selection;
}

/** Keeps the `v-model` values and the table in step, in both directions. */
export function bindModels<TRow extends object>(table: DataTable<TRow>, models: TableModels, guard: SyncGuard): void {
    table.on('stateChange', ({ state }) => {
        writeModels(models, state);
    });
    const apply = (change: () => void): void => {
        guard.run(change);
        // The table may have adjusted the value (an out-of-range page, an unknown column), so send back what it used.
        writeModels(models, table.getState());
    };
    watch(models.page, (page) => {
        apply(() => {
            table.setPage(page);
        });
    });
    watch(models.pageSize, (pageSize) => {
        apply(() => {
            table.setPageSize(pageSize);
        });
    });
    watch(models.sorting, (sorting) => {
        apply(() => {
            table.setSorting(sorting);
        });
    });
    watch(models.search, (search) => {
        apply(() => {
            table.setSearch(search);
        });
    });
    watch(models.columnFilters, (filters) => {
        apply(() => {
            table.setColumnFilters(filters);
        });
    });
    watch(models.selection, (selection) => {
        apply(() => {
            table.setSelection(selection);
        });
    });
}
