import { sanitizeColumnLayout } from '../features/columns';
import { sanitizeFilters, updateFilter } from '../features/filtering';
import { MAX_PAGE_SIZE } from '../features/pagination';
import { sanitizeSearch } from '../features/search';
import { sameIds, sanitizeSelection, selectPage, toggleSelected } from '../features/selection';
import { sameSorting, sanitizeSorting, toggleSorting } from '../features/sorting';
import { clamp } from '../kernel';
import type { Emitter, RowId, Store } from '../kernel';
import type { Models } from './models';
import type { ChangeSource, DataTable, DataTableEvents, DataTableOptions, DataTableState, StateChange } from './types';

export interface ActionContext<TRow extends object> {
    readonly store: Store<DataTableState>;
    readonly emitter: Emitter<DataTableEvents<TRow>>;
    readonly models: Models<TRow>;
    readonly options: () => DataTableOptions<TRow>;
    readonly rowId: (row: TRow) => RowId;
    readonly selectedRows: () => readonly TRow[];
    readonly initialState: DataTableState;
}

export type Actions<TRow extends object> = Pick<
    DataTable<TRow>,
    'setPage' | 'setPageSize' | 'toggleSort' | 'setSorting' | 'setFilter' | 'setColumnFilters' | 'setSearch' | 'toggleRow' | 'selectPage' | 'setSelection' | 'setColumnLayout' | 'reset'
>;

/** Applies a change, then sends its own event followed by `stateChange`. Does nothing when nothing changed. */
function commit<TRow extends object>(ctx: ActionContext<TRow>, patch: Partial<DataTableState>, change: StateChange, emitSpecific: (state: DataTableState) => void): void {
    if (!ctx.store.setState(patch)) return;
    const state = ctx.store.getState();
    emitSpecific(state);
    ctx.emitter.emit('stateChange', { state, change });
}

/** Unless the table keeps selection across pages, changing what's shown clears it silently (as in v3). */
function clearSelection<TRow extends object>(ctx: ActionContext<TRow>): Partial<DataTableState> {
    return ctx.options().preserveSelection === true || ctx.store.getState().selection.length === 0 ? {} : { selection: [] };
}

/** Filters and search go back to page 1 without a `pageChange` event (as in v3). */
function firstPage(state: DataTableState): Partial<DataTableState> {
    return state.pagination.page === 1 ? {} : { pagination: { ...state.pagination, page: 1 } };
}

function pagingActions<TRow extends object>(ctx: ActionContext<TRow>): Pick<Actions<TRow>, 'setPage' | 'setPageSize'> {
    return {
        setPage(page, source = 'api') {
            const { pagination } = ctx.store.getState();
            const target = clamp(Math.round(page), 1, ctx.models.pagination().maxPage);
            if (!Number.isFinite(target) || target === pagination.page) return;
            commit(ctx, { pagination: { ...pagination, page: target }, ...clearSelection(ctx) }, { reason: 'page', source }, (state) => {
                ctx.emitter.emit('pageChange', { page: state.pagination.page, source });
            });
        },
        setPageSize(pageSize, source = 'api') {
            const size = Math.round(pageSize);
            if (!Number.isFinite(size) || size < 1 || size > MAX_PAGE_SIZE || size === ctx.store.getState().pagination.pageSize) return;
            commit(ctx, { pagination: { page: 1, pageSize: size }, ...clearSelection(ctx) }, { reason: 'pageSize', source }, (state) => {
                ctx.emitter.emit('pageSizeChange', { pageSize: state.pagination.pageSize, source });
            });
        },
    };
}

function queryActions<TRow extends object>(ctx: ActionContext<TRow>): Pick<Actions<TRow>, 'toggleSort' | 'setSorting' | 'setSearch'> {
    const findColumn = (field: string) => ctx.models.columns().find((column) => column.field === field);
    const emitSort = (source: ChangeSource) => (state: DataTableState) => {
        ctx.emitter.emit('sortChange', { sorting: state.sorting, source });
    };
    return {
        // Sorting doesn't change the page (as in v3).
        toggleSort(field, source = 'api') {
            if (ctx.options().sortable !== true || findColumn(field)?.sortable !== true) return;
            const sorting = toggleSorting(ctx.store.getState().sorting, field);
            commit(ctx, { sorting, ...clearSelection(ctx) }, { reason: 'sort', source }, emitSort(source));
        },
        setSorting(sorting, source = 'api') {
            const next = sanitizeSorting(sorting, ctx.models.columns());
            if (sameSorting(next, ctx.store.getState().sorting)) return;
            commit(ctx, { sorting: next, ...clearSelection(ctx) }, { reason: 'sort', source }, emitSort(source));
        },
        setSearch(search, source = 'api') {
            const state = ctx.store.getState();
            const next = sanitizeSearch(search);
            if (next === state.search) return;
            commit(ctx, { search: next, ...firstPage(state), ...clearSelection(ctx) }, { reason: 'search', source }, (updated) => {
                ctx.emitter.emit('searchChange', { search: updated.search, source });
            });
        },
    };
}

function filterActions<TRow extends object>(ctx: ActionContext<TRow>): Pick<Actions<TRow>, 'setFilter' | 'setColumnFilters'> {
    const commitFilters = (columnFilters: DataTableState['columnFilters'], source: ChangeSource): void => {
        const state = ctx.store.getState();
        commit(ctx, { columnFilters, ...firstPage(state), ...clearSelection(ctx) }, { reason: 'filter', source }, (next) => {
            ctx.emitter.emit('filterChange', { columnFilters: next.columnFilters, source });
        });
    };
    return {
        setFilter(field, patch, source = 'api') {
            const column = ctx.models.columns().find((candidate) => candidate.field === field);
            const current = ctx.store.getState().columnFilters;
            const columnFilters = column ? updateFilter(current, column, patch) : current;
            if (columnFilters !== current) commitFilters(columnFilters, source);
        },
        setColumnFilters(filters, source = 'api') {
            const next = sanitizeFilters(filters, ctx.models.columns());
            if (JSON.stringify(next) !== JSON.stringify(ctx.store.getState().columnFilters)) commitFilters(next, source);
        },
    };
}

function selectionActions<TRow extends object>(ctx: ActionContext<TRow>): Pick<Actions<TRow>, 'toggleRow' | 'selectPage' | 'setSelection'> {
    const commitSelection = (selection: readonly RowId[], source: ChangeSource): void => {
        if (sameIds(selection, ctx.store.getState().selection)) return;
        commit(ctx, { selection }, { reason: 'selection', source }, (state) => {
            ctx.emitter.emit('selectionChange', { selection: state.selection, rows: ctx.selectedRows(), source });
        });
    };
    return {
        toggleRow(row, source = 'api') {
            commitSelection(toggleSelected(ctx.store.getState().selection, ctx.rowId(row)), source);
        },
        selectPage(checked, source = 'api') {
            const pageIds = ctx.models.pageRows().map((row) => ctx.rowId(row));
            commitSelection(selectPage(ctx.store.getState().selection, pageIds, checked, ctx.options().preserveSelection === true), source);
        },
        setSelection(ids, source = 'api') {
            commitSelection(sanitizeSelection(ids), source);
        },
    };
}

function layoutActions<TRow extends object>(ctx: ActionContext<TRow>): Pick<Actions<TRow>, 'setColumnLayout' | 'reset'> {
    return {
        setColumnLayout(layout, source = 'api') {
            const current = ctx.store.getState().columns;
            const fields = new Set(ctx.options().columns.map((def) => def.field as string));
            const next = sanitizeColumnLayout({ ...current, ...layout }, fields);
            if (JSON.stringify(next) === JSON.stringify(current)) return;
            commit(ctx, { columns: next }, { reason: 'columns', source }, (state) => {
                ctx.emitter.emit('columnsChange', { columns: state.columns, source });
            });
        },
        // During a reset, only `reset` and `stateChange` are sent (as in v3).
        reset(source = 'api') {
            const next: DataTableState = { ...ctx.initialState, columns: ctx.store.getState().columns };
            ctx.emitter.only(['reset', 'stateChange'], () => {
                ctx.store.setState(next);
                ctx.emitter.emit('reset', { source });
                ctx.emitter.emit('stateChange', { state: ctx.store.getState(), change: { reason: 'reset', source } });
            });
        },
    };
}

export function createActions<TRow extends object>(ctx: ActionContext<TRow>): Actions<TRow> {
    return { ...pagingActions(ctx), ...queryActions(ctx), ...filterActions(ctx), ...selectionActions(ctx), ...layoutActions(ctx) };
}
