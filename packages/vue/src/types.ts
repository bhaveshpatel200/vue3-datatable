import type {
    ColumnDef,
    ColumnFilters,
    ColumnLayout,
    CsvExportOptions,
    DataSource,
    DataTablePlugin,
    DataTableState,
    ResolvedColumn,
    RowId,
    SortDescriptor,
    StateChange,
} from '@bhplugin/datatable-core';
import type { DataTableMessagesInput } from './messages';
import type { RowClass } from './utils/classes';

/** Props of `<BhDataTable>`. Only `columns` is required; every other prop has a default. */
export interface BhDataTableProps<TRow extends object> {
    readonly columns: readonly ColumnDef<TRow>[];
    /** @default [] */
    readonly rows?: readonly TRow[];
    /** Field (dot paths allowed) or function giving each row a unique id. Without it, rows are identified by position. */
    readonly rowKey?: string | ((row: TRow) => RowId);
    /** In server mode the table doesn't filter, sort or page: listen to `state-change` and load the page yourself. @default 'client' */
    readonly mode?: 'client' | 'server';
    /** Rows across all pages, in server mode. @default 0 */
    readonly totalRows?: number;
    /** Loads rows from a server. Implies server mode and handles loading and cancelling for you. */
    readonly dataSource?: DataSource<TRow>;
    /** Shows skeleton rows, or a loader over existing rows. @default false */
    readonly loading?: boolean;
    /** @default true */
    readonly striped?: boolean;
    /** @default true */
    readonly hover?: boolean;
    /** @default false */
    readonly bordered?: boolean;
    /** @default false */
    readonly compact?: boolean;
    /** Adds a checkbox column for selecting rows. @default false */
    readonly selectable?: boolean;
    /** Clicking a row toggles its checkbox. @default false */
    readonly selectRowOnClick?: boolean;
    /** Keep the selection when the page, sorting, filters or search change. @default false */
    readonly preserveSelection?: boolean;
    /** @default false */
    readonly sortable?: boolean;
    /** Shows a filter under each column title. @default false */
    readonly columnFilter?: boolean;
    /** @default true */
    readonly pagination?: boolean;
    /** @default [10, 20, 30, 50, 100] */
    readonly pageSizeOptions?: readonly number[];
    /** @default true */
    readonly showPageSize?: boolean;
    /** @default true */
    readonly showNumbers?: boolean;
    /** How many page-number buttons to show at most. @default 5 */
    readonly pageWindowSize?: number;
    /** @default true */
    readonly showFirstPage?: boolean;
    /** @default true */
    readonly showLastPage?: boolean;
    /** Skeleton rows shown while loading with no rows yet. @default 10 */
    readonly skeletonRowCount?: number;
    /** @default false */
    readonly stickyHeader?: boolean;
    /** Table height when `stickyHeader` is on. @default '500px' */
    readonly height?: string;
    /** @default false */
    readonly stickyFirstColumn?: boolean;
    /** Repeats the header row below the table. @default false */
    readonly cloneHeaderInFooter?: boolean;
    /** Class for each body row: a value, or a function of the row. */
    readonly rowClass?: RowClass<TRow>;
    /** Class for each body cell: a value, or a function of the row. */
    readonly cellClass?: RowClass<TRow>;
    /** Texts to replace, for translation. */
    readonly messages?: DataTableMessagesInput;
    /** Plugins for this table only, added to the ones registered app-wide. @experimental */
    readonly plugins?: readonly DataTablePlugin<TRow>[];
    /** @pro Lets users resize columns. Needs `@bhplugin/datatable-pro`. */
    readonly resizableColumns?: boolean;
    /** @pro Lets users drag columns to a new position. Needs `@bhplugin/datatable-pro`. */
    readonly reorderableColumns?: boolean;
    /** @pro Lets users pin columns left or right. Needs `@bhplugin/datatable-pro`. */
    readonly pinnableColumns?: boolean;
    /** @pro Shows a menu for hiding and showing columns. Needs `@bhplugin/datatable-pro`. */
    readonly columnChooser?: boolean;
    /** @pro Shows an "Export to Excel" button. Needs `@bhplugin/datatable-pro`. */
    readonly excelExportButton?: boolean;
    /** @pro Options for the Excel button (file name, sheet name, all rows in server mode). Needs `@bhplugin/datatable-pro`. */
    readonly excelExportOptions?: ExcelExportOptions<TRow>;
    /** @pro Remembers the column layout in the browser under this key. Needs `@bhplugin/datatable-pro`. */
    readonly columnStateKey?: string;
}

/** Events of `<BhDataTable>`. In templates, write them in kebab case: `@page-change`. */
export interface BhDataTableEmits<TRow extends object> {
    /** After any change of page, page size, sorting, filters, search, selection, columns or a reset. Use it to load data in server mode. */
    stateChange: [payload: { readonly state: DataTableState; readonly change: StateChange }];
    pageChange: [page: number];
    pageSizeChange: [pageSize: number];
    sortChange: [sorting: readonly SortDescriptor[]];
    filterChange: [columnFilters: ColumnFilters];
    searchChange: [search: string];
    selectionChange: [payload: { readonly selection: readonly RowId[]; readonly rows: readonly TRow[] }];
    columnsChange: [columns: ColumnLayout];
    rowClick: [row: TRow];
    rowDblclick: [row: TRow];
    reset: [];
    /** `dataSource` failed or returned something that isn't `{ rows, total }`. */
    dataError: [error: unknown];
}

export interface CellSlotProps<TRow extends object> {
    readonly row: TRow;
    /** The raw value at the column's field. */
    readonly value: unknown;
    /** The text the table would show: the column's `format` result, or the value. */
    readonly text: unknown;
    readonly column: ResolvedColumn<TRow>;
    /** Position of the row on the current page. */
    readonly index: number;
}

export interface HeaderSlotProps<TRow extends object> {
    readonly column: ResolvedColumn<TRow>;
}

/** Options for `exportCsv()`. */
export interface CsvDownloadOptions extends CsvExportOptions {
    /** @default 'export.csv' */
    readonly filename?: string | undefined;
}

/** Options for `exportExcel()`, implemented by `@bhplugin/datatable-pro`. */
export interface ExcelExportOptions<TRow extends object> {
    readonly filename?: string | undefined;
    readonly sheetName?: string | undefined;
    readonly onlySelected?: boolean | undefined;
    /**
     * Supplies every row to export in server mode, where the table holds only the current page. Gets the
     * table state (sorting, filters, search) so it can ask the server for the same rows.
     */
    readonly getExportRows?: ((state: DataTableState) => readonly TRow[] | Promise<readonly TRow[]>) | undefined;
}
