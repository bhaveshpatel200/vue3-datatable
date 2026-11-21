import { toCsv } from '../features/csv';
import { conditionsFor, getFilter } from '../features/filtering';
import { getSelectAllState } from '../features/selection';
import { createEmitter, createStore, getValue, memo, own } from '../kernel';
import type { Emitter, RowId, Store } from '../kernel';
import { createActions } from './actions';
import type { Actions } from './actions';
import { createDataController } from './data';
import type { DataController } from './data';
import { createModels } from './models';
import type { Models } from './models';
import { callPluginApi, resolvePlugins, setupPlugins, warnMissingPro } from './plugins';
import { sanitizeState, toQuery } from './state';
import { DATA_CHANGE_REASONS } from './types';
import type { Cleanup, DataTable, DataTableEvents, DataTableOptions, DataTablePlugin, DataTableState } from './types';

interface Runtime<TRow extends object> {
    options: DataTableOptions<TRow>;
    version: number;
    table: DataTable<TRow> | undefined;
    readonly cleanups: Cleanup[];
    readonly listeners: Set<() => void>;
    readonly store: Store<DataTableState>;
    readonly emitter: Emitter<DataTableEvents<TRow>>;
    readonly plugins: readonly DataTablePlugin<TRow>[];
    readonly initialState: DataTableState;
}

interface Parts<TRow extends object> {
    readonly models: Models<TRow>;
    readonly data: DataController<TRow>;
    readonly actions: Actions<TRow>;
    readonly rows: () => readonly TRow[];
    readonly rowId: (row: TRow) => RowId;
    readonly selectedIds: () => ReadonlySet<RowId>;
    readonly selectedRows: () => readonly TRow[];
}

const notify = <TRow extends object>(runtime: Runtime<TRow>): void => {
    for (const listener of [...runtime.listeners]) listener();
};

const isServer = <TRow extends object>(options: DataTableOptions<TRow>): boolean => options.mode === 'server' || options.dataSource !== undefined;

function createRuntime<TRow extends object>(options: DataTableOptions<TRow>): Runtime<TRow> {
    const initialState = sanitizeState(options.initialState, options.columns);
    return {
        options,
        version: 0,
        table: undefined,
        cleanups: [],
        listeners: new Set(),
        store: createStore(initialState),
        emitter: createEmitter(),
        plugins: resolvePlugins(options.plugins),
        initialState,
    };
}

function createRowIdResolver<TRow extends object>(runtime: Runtime<TRow>, rows: () => readonly TRow[]): (row: TRow) => RowId {
    const indexOf = memo(([list]: readonly [readonly TRow[]]) => new Map(list.map((row, index) => [row, index] as const)));
    return (row) => {
        const key = runtime.options.rowKey;
        if (typeof key === 'function') return key(row);
        const value = key === undefined ? undefined : getValue(row, key);
        if (typeof value === 'string' || typeof value === 'number') return value;
        return indexOf([rows()]).get(row) ?? -1;
    };
}

function createParts<TRow extends object>(runtime: Runtime<TRow>): Parts<TRow> {
    const { store, emitter } = runtime;
    const table = (): DataTable<TRow> => {
        if (!runtime.table) throw new Error('[@bhplugin/datatable] The table is still being created.');
        return runtime.table;
    };
    const data = createDataController<TRow>({
        source: () => runtime.options.dataSource,
        query: () => toQuery(store.getState()),
        emitter,
        notify: () => {
            notify(runtime);
        },
    });
    const rows = (): readonly TRow[] => data.result()?.rows ?? runtime.options.rows ?? [];
    const rowId = createRowIdResolver(runtime, rows);
    const models = createModels<TRow>({
        options: () => runtime.options,
        state: () => store.getState(),
        rows,
        server: () => isServer(runtime.options),
        serverTotal: () => data.result()?.total ?? runtime.options.totalRows ?? 0,
        version: () => runtime.version,
        plugins: runtime.plugins,
        table,
    });
    const idSet = memo(([selection]: readonly [readonly RowId[]]) => new Set(selection));
    const selectedIds = (): ReadonlySet<RowId> => idSet([store.getState().selection]);
    const selectedRows = (): readonly TRow[] => rows().filter((row) => selectedIds().has(rowId(row)));
    const actions = createActions<TRow>({ store, emitter, models, options: () => runtime.options, rowId, selectedRows, initialState: runtime.initialState });
    return { models, data, actions, rows, rowId, selectedIds, selectedRows };
}

function readMethods<TRow extends object>(runtime: Runtime<TRow>, parts: Parts<TRow>): Omit<DataTable<TRow>, keyof Actions<TRow> | 'setOptions' | 'refresh' | 'invalidate' | 'destroy'> {
    const { models } = parts;
    const { store } = runtime;
    const typeOf = (field: string) => models.columns().find((column) => column.field === field)?.type ?? 'text';
    return {
        getState: () => store.getState(),
        subscribe(listener) {
            runtime.listeners.add(listener);
            return () => {
                runtime.listeners.delete(listener);
            };
        },
        on: (event, handler) => runtime.emitter.on(event, handler),
        getColumns: () => models.columns(),
        getVisibleColumns: () => models.visibleColumns(),
        getFilter: (field) => getFilter(store.getState().columnFilters, field, typeOf(field)),
        getFilterConditions: (field) => conditionsFor(typeOf(field)),
        getRows: () => parts.rows(),
        getFilteredRows: () => models.filteredRows(),
        getPageRows: () => models.pageRows(),
        getTotalRows: () => models.totalRows(),
        getPagination: () => models.pagination(),
        getRowId: (row) => parts.rowId(row),
        getCellValue: (row, field) => getValue(row, field),
        hasFeature: (feature) => runtime.options.proFeatures?.includes(feature) === true,
        getPluginOption: (name) => (runtime.options.pluginOptions ? own(runtime.options.pluginOptions, name) : undefined),
        isLoading: () => parts.data.loading(),
        isSelected: (row) => parts.selectedIds().has(parts.rowId(row)),
        getSelectAllState: () =>
            getSelectAllState(
                models.pageRows().map((row) => parts.rowId(row)),
                store.getState().selection,
            ),
        getSelectedRows: () => parts.selectedRows(),
        toCsv: (options) => toCsv(options?.onlySelected === true ? parts.selectedRows() : models.filteredRows(), models.visibleColumns(), options),
        getPlugins: () => runtime.plugins,
        callPluginApi: (method, ...args) => {
            if (!runtime.table) return undefined;
            return callPluginApi(runtime.plugins, runtime.table, method, args);
        },
    };
}

function lifecycleMethods<TRow extends object>(runtime: Runtime<TRow>, parts: Parts<TRow>): Pick<DataTable<TRow>, 'setOptions' | 'refresh' | 'invalidate' | 'destroy'> {
    return {
        setOptions(patch) {
            const previousRows = parts.rows();
            runtime.options = { ...runtime.options, ...patch };
            // New rows clear the selection silently, as in v3.
            const rowsChanged = patch.rows !== undefined && patch.rows !== previousRows;
            if (rowsChanged && runtime.options.preserveSelection !== true) runtime.store.setState({ selection: [] });
            notify(runtime);
        },
        refresh: () => {
            parts.data.load();
        },
        invalidate() {
            runtime.version += 1;
            notify(runtime);
        },
        destroy() {
            parts.data.abort();
            for (const cleanup of runtime.cleanups.splice(0)) cleanup();
            runtime.listeners.clear();
        },
    };
}

/** Creates a table: state, row pipeline, events and plugins, with no framework and no DOM. */
export function createDataTable<TRow extends object>(options: DataTableOptions<TRow>): DataTable<TRow> {
    const runtime = createRuntime(options);
    const parts = createParts(runtime);
    const table: DataTable<TRow> = { ...readMethods(runtime, parts), ...parts.actions, ...lifecycleMethods(runtime, parts) };
    runtime.table = table;
    runtime.store.subscribe(() => {
        notify(runtime);
    });
    runtime.emitter.on('stateChange', ({ change }) => {
        if (DATA_CHANGE_REASONS.has(change.reason)) parts.data.load();
    });
    runtime.cleanups.push(...setupPlugins(runtime.plugins, table));
    warnMissingPro(options.proFeatures, options.columns, runtime.plugins);
    return table;
}
