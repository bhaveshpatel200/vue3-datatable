import type { ColumnDef, ColumnLayout, ResolvedColumn } from '../features/columns';
import type { CsvOptions } from '../features/csv';
import type { ColumnFilter, ColumnFilters, FilterCondition, FilterPatch } from '../features/filtering';
import type { PaginationInfo } from '../features/pagination';
import type { SelectAllState } from '../features/selection';
import type { SortDescriptor } from '../features/sorting';
import type { RowId } from '../kernel';

/** Who caused a change: the person using the table, or code calling the API. */
export type ChangeSource = 'user' | 'api';

export type ChangeReason = 'page' | 'pageSize' | 'sort' | 'filter' | 'search' | 'selection' | 'columns' | 'reset';

export interface StateChange {
    readonly reason: ChangeReason;
    readonly source: ChangeSource;
}

/** Changes after which a server-mode table needs new rows. */
export const DATA_CHANGE_REASONS: ReadonlySet<ChangeReason> = new Set<ChangeReason>(['page', 'pageSize', 'sort', 'filter', 'search', 'reset']);

/** Everything the user can change. Serializable, so it can be saved and restored. */
export interface DataTableState {
    readonly pagination: { readonly page: number; readonly pageSize: number };
    readonly sorting: readonly SortDescriptor[];
    readonly columnFilters: ColumnFilters;
    readonly search: string;
    readonly selection: readonly RowId[];
    readonly columns: ColumnLayout;
}

/** What a server-mode table asks the server for. */
export interface DataTableQuery {
    readonly page: number;
    readonly pageSize: number;
    /** Rows to skip: `(page - 1) * pageSize`. */
    readonly offset: number;
    readonly sorting: readonly SortDescriptor[];
    readonly columnFilters: ColumnFilters;
    readonly search: string;
}

export interface DataSourceResult<TRow> {
    /** The rows of the requested page. */
    readonly rows: readonly TRow[];
    /** Rows across all pages. */
    readonly total: number;
}

/** Loads one page from a server. Pass `signal` to `fetch` so outdated requests are cancelled. */
export type DataSource<TRow> = (query: DataTableQuery, context: { readonly signal: AbortSignal }) => Promise<DataSourceResult<TRow>>;

/** Table options that need `@bhplugin/datatable-pro`. Each matches a framework prop, such as `resizable-columns`. */
export type ProFeature = 'resizableColumns' | 'reorderableColumns' | 'pinnableColumns' | 'columnChooser' | 'excelExportButton';

export interface DataTableOptions<TRow extends object> {
    readonly columns: readonly ColumnDef<TRow>[];
    readonly rows?: readonly TRow[] | undefined;
    /** Field (dot paths allowed) or function giving each row a unique id. Without it, rows are identified by position. */
    readonly rowKey?: string | ((row: TRow) => RowId) | undefined;
    /** In server mode the table doesn't filter, sort or page; the server does. @default 'client' */
    readonly mode?: 'client' | 'server' | undefined;
    /** Rows across all pages, in server mode. */
    readonly totalRows?: number | undefined;
    /** @default true */
    readonly pagination?: boolean | undefined;
    /** @default false */
    readonly sortable?: boolean | undefined;
    /** Show and apply per-column filters. @default false */
    readonly columnFilter?: boolean | undefined;
    /** Keep the selection when the page, sorting, filters or search change. @default false */
    readonly preserveSelection?: boolean | undefined;
    /** How many page-number buttons to show at most. @default 5 */
    readonly pageWindowSize?: number | undefined;
    /** Loads rows from a server. Implies server mode. */
    readonly dataSource?: DataSource<TRow> | undefined;
    /** Starting state. Treated as untrusted and validated. */
    readonly initialState?: Partial<DataTableState> | undefined;
    /** Plugins for this table only, added to the ones registered app-wide. */
    readonly plugins?: readonly DataTablePlugin<TRow>[] | undefined;
    /** Pro options the framework component turned on. Plugins read them with `hasFeature()`. */
    readonly proFeatures?: readonly ProFeature[] | undefined;
    /** Settings for plugins, such as Pro's `excelExport` options. Plugins read them with `getPluginOption()`. */
    readonly pluginOptions?: Readonly<Record<string, unknown>> | undefined;
}

export interface CsvExportOptions extends CsvOptions {
    /** Export only the selected rows. @default false */
    readonly onlySelected?: boolean | undefined;
}

export interface DataTableEvents<TRow extends object> {
    stateChange: { readonly state: DataTableState; readonly change: StateChange };
    pageChange: { readonly page: number; readonly source: ChangeSource };
    pageSizeChange: { readonly pageSize: number; readonly source: ChangeSource };
    sortChange: { readonly sorting: readonly SortDescriptor[]; readonly source: ChangeSource };
    filterChange: { readonly columnFilters: ColumnFilters; readonly source: ChangeSource };
    searchChange: { readonly search: string; readonly source: ChangeSource };
    selectionChange: { readonly selection: readonly RowId[]; readonly rows: readonly TRow[]; readonly source: ChangeSource };
    columnsChange: { readonly columns: ColumnLayout; readonly source: ChangeSource };
    reset: { readonly source: ChangeSource };
    loadingChange: { readonly loading: boolean };
    dataError: { readonly error: unknown };
}

/** The point in the row pipeline where a plugin's `transformRows` runs. */
export type RowStage = 'filtered' | 'sorted' | 'page';

export type Cleanup = () => void;

/**
 * Plain-DOM UI for plugins. The framework table creates an empty element and hands it over; the
 * plugin fills it and returns a cleanup function. The plugin never touches nodes outside it.
 */
export interface PluginMounts<TRow extends object> {
    readonly toolbar?: ((element: HTMLElement, table: DataTable<TRow>) => Cleanup) | undefined;
    readonly overlay?: ((element: HTMLElement, table: DataTable<TRow>) => Cleanup) | undefined;
    readonly headerCell?: ((element: HTMLElement, column: ResolvedColumn<TRow>, table: DataTable<TRow>) => Cleanup) | undefined;
}

/** Extends a table. Built-in features and Pro use the same hooks. @experimental */
export interface DataTablePlugin<TRow extends object = Record<string, unknown>> {
    readonly name: string;
    /** Pro features this plugin implements. */
    readonly provides?: readonly ProFeature[] | undefined;
    /** Runs once when the table is created. May return a cleanup function. */
    readonly setup?: ((table: DataTable<TRow>) => unknown) | undefined;
    /** Runs after the built-in column resolution. May reorder, hide, size or decorate columns. */
    readonly transformColumns?: ((columns: readonly ResolvedColumn<TRow>[], table: DataTable<TRow>) => readonly ResolvedColumn<TRow>[]) | undefined;
    /** Runs after each stage of the row pipeline. */
    readonly transformRows?: ((rows: readonly TRow[], stage: RowStage, table: DataTable<TRow>) => readonly TRow[]) | undefined;
    /**
     * Functions that back table methods such as `resetColumns()`. Each receives the calling table first,
     * because one app-wide plugin serves every table.
     */
    readonly api?: Readonly<Record<string, (table: DataTable<TRow>, ...args: never[]) => unknown>> | undefined;
    readonly mount?: PluginMounts<TRow> | undefined;
}

export interface DataTable<TRow extends object> {
    getState(): DataTableState;
    /** Calls `listener` after any change that affects what the table shows. */
    subscribe(listener: () => void): () => void;
    on<K extends keyof DataTableEvents<TRow>>(event: K, handler: (payload: DataTableEvents<TRow>[K]) => void): () => void;

    /** All columns, in display order, including hidden ones. */
    getColumns(): readonly ResolvedColumn<TRow>[];
    getVisibleColumns(): readonly ResolvedColumn<TRow>[];
    getFilter(field: string): ColumnFilter;
    getFilterConditions(field: string): readonly FilterCondition[];

    /** The rows the table was given, or the latest page from `dataSource`. */
    getRows(): readonly TRow[];
    /** Rows after filters, search and sorting, across all pages. */
    getFilteredRows(): readonly TRow[];
    getPageRows(): readonly TRow[];
    getTotalRows(): number;
    getPagination(): PaginationInfo;
    getRowId(row: TRow): RowId;
    /** The raw value at `field` (dot paths allowed), or `undefined`. */
    getCellValue(row: TRow, field: string): unknown;
    /** Whether a Pro option such as `resizableColumns` is turned on for this table. */
    hasFeature(feature: ProFeature): boolean;
    /** A plugin setting from the `pluginOptions` option, or `undefined`. */
    getPluginOption(name: string): unknown;
    isLoading(): boolean;

    isSelected(row: TRow): boolean;
    getSelectAllState(): SelectAllState;
    getSelectedRows(): readonly TRow[];

    setPage(page: number, source?: ChangeSource): void;
    setPageSize(pageSize: number, source?: ChangeSource): void;
    toggleSort(field: string, source?: ChangeSource): void;
    setSorting(sorting: readonly SortDescriptor[], source?: ChangeSource): void;
    setFilter(field: string, patch: FilterPatch, source?: ChangeSource): void;
    /** Replaces every column filter. The input is validated like `initialState`. */
    setColumnFilters(filters: ColumnFilters, source?: ChangeSource): void;
    setSearch(search: string, source?: ChangeSource): void;
    toggleRow(row: TRow, source?: ChangeSource): void;
    /** Selects or unselects every row on the current page. */
    selectPage(checked: boolean, source?: ChangeSource): void;
    setSelection(ids: readonly RowId[], source?: ChangeSource): void;
    setColumnLayout(layout: Partial<ColumnLayout>, source?: ChangeSource): void;
    /** Restores the starting state (except the column layout). Sends only `reset` and `stateChange`. */
    reset(source?: ChangeSource): void;

    /** Updates options such as `rows`, `columns` or `totalRows`. */
    setOptions(options: Partial<DataTableOptions<TRow>>): void;
    /** Loads the current page again from `dataSource`. */
    refresh(): void;
    /** Recomputes columns and rows. For plugins whose output depends on their own state. */
    invalidate(): void;
    toCsv(options?: CsvExportOptions): string;
    /** The plugins this table uses: the app-wide ones plus its own. */
    getPlugins(): readonly DataTablePlugin<TRow>[];
    /** Calls a method a plugin provides, such as `exportExcel`. Warns when no plugin has it. */
    callPluginApi(method: string, ...args: readonly unknown[]): unknown;
    destroy(): void;
}
