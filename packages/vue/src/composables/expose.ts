import type { ColumnFilters, ColumnLayout, DataTable, RowId } from '@bhplugin/datatable-core';
import type { CsvDownloadOptions, ExcelExportOptions } from '../types';
import { downloadFile, safeFileName } from '../utils/download';

/** Makes Excel read a CSV file as UTF-8. */
const BYTE_ORDER_MARK = String.fromCodePoint(0xfeff);
const NO_LAYOUT: ColumnLayout = { order: [], visibility: {}, widths: {}, pinned: {} };

/** Methods of `<BhDataTable>`, reached through a template ref. */
export interface BhDataTableExpose<TRow extends object> {
    /** The underlying table, with every action and read method. */
    readonly table: DataTable<TRow>;
    /** Restores the starting page, sorting, filters, search and selection. */
    reset(): void;
    /** Loads the current page again from `dataSource`. */
    refresh(): void;
    getSelectedRows(): readonly TRow[];
    /** Rows after filters, search and sorting, across all pages. */
    getFilteredRows(): readonly TRow[];
    /** Rows of the current page. */
    getPageRows(): readonly TRow[];
    getColumnFilters(): ColumnFilters;
    clearSelection(): void;
    setSelection(ids: readonly RowId[]): void;
    toggleRow(row: TRow): void;
    isSelected(row: TRow): boolean;
    /** Selects (or with `false`, unselects) every row on the current page. */
    selectPage(checked?: boolean): void;
    /** The filtered and sorted rows (or only the selected ones) as CSV text. */
    toCsv(options?: CsvDownloadOptions): string;
    /** Downloads the filtered and sorted rows (or only the selected ones) as a CSV file. Browser only. */
    exportCsv(options?: CsvDownloadOptions): void;
    /** Column order, visibility, widths and pinning, for saving and restoring a layout. */
    getColumnState(): ColumnLayout;
    setColumnState(layout: Partial<ColumnLayout>): void;
    /** Undoes every change to the column order, visibility, widths and pinning. */
    resetColumns(): void;
    /** @pro Downloads an .xlsx file. Needs `@bhplugin/datatable-pro`. */
    exportExcel(options?: ExcelExportOptions<TRow>): Promise<void>;
}

export function createExpose<TRow extends object>(table: DataTable<TRow>): BhDataTableExpose<TRow> {
    return {
        table,
        reset: () => {
            table.reset();
        },
        refresh: () => {
            table.refresh();
        },
        getSelectedRows: () => table.getSelectedRows(),
        getFilteredRows: () => table.getFilteredRows(),
        getPageRows: () => table.getPageRows(),
        getColumnFilters: () => table.getState().columnFilters,
        clearSelection: () => {
            table.setSelection([]);
        },
        setSelection: (ids) => {
            table.setSelection(ids);
        },
        toggleRow: (row) => {
            table.toggleRow(row);
        },
        isSelected: (row) => table.isSelected(row),
        selectPage: (checked = true) => {
            table.selectPage(checked);
        },
        toCsv: (options) => table.toCsv(options),
        exportCsv: (options) => {
            downloadFile(`${BYTE_ORDER_MARK}${table.toCsv(options)}`, safeFileName(options?.filename, '.csv', 'export'), 'text/csv;charset=utf-8');
        },
        getColumnState: () => table.getState().columns,
        setColumnState: (layout) => {
            table.setColumnLayout(layout);
        },
        resetColumns: () => {
            table.setColumnLayout(NO_LAYOUT);
        },
        exportExcel: async (options) => {
            await table.callPluginApi('exportExcel', options);
        },
    };
}
