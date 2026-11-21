import { resolveColumns } from '../features/columns';
import type { ColumnDef, ColumnLayout, ResolvedColumn } from '../features/columns';
import { applyColumnFilters } from '../features/filtering';
import type { ColumnFilters } from '../features/filtering';
import { getPagination, paginate } from '../features/pagination';
import type { PaginationInfo } from '../features/pagination';
import { applySearch } from '../features/search';
import { applySorting } from '../features/sorting';
import type { SortDescriptor } from '../features/sorting';
import { memo } from '../kernel';
import { runColumnTransforms, runRowStage } from './plugins';
import type { DataTable, DataTableOptions, DataTablePlugin, DataTableState } from './types';

const DEFAULT_WINDOW_SIZE = 5;

/** Where the models read their inputs. */
export interface ModelSource<TRow extends object> {
    readonly options: () => DataTableOptions<TRow>;
    readonly state: () => DataTableState;
    readonly rows: () => readonly TRow[];
    readonly server: () => boolean;
    readonly serverTotal: () => number;
    readonly version: () => number;
    readonly plugins: readonly DataTablePlugin<TRow>[];
    readonly table: () => DataTable<TRow>;
}

/** Derived columns and rows, recomputed only when their inputs change. */
export interface Models<TRow extends object> {
    columns(): readonly ResolvedColumn<TRow>[];
    visibleColumns(): readonly ResolvedColumn<TRow>[];
    /** Rows after filters, search and sorting, across all pages. */
    filteredRows(): readonly TRow[];
    totalRows(): number;
    pagination(): PaginationInfo;
    pageRows(): readonly TRow[];
}

type Columns<TRow extends object> = readonly ResolvedColumn<TRow>[];
type Rows<TRow extends object> = readonly TRow[];

function createColumnModels<TRow extends object>(source: ModelSource<TRow>): Pick<Models<TRow>, 'columns' | 'visibleColumns'> {
    const resolve = memo(([defs, layout]: readonly [readonly ColumnDef<TRow>[], ColumnLayout, number]) => runColumnTransforms(source.plugins, resolveColumns(defs, layout), source.table()));
    const visible = memo(([all]: readonly [Columns<TRow>]) => all.filter((column) => !column.hidden));
    const columns = (): Columns<TRow> => resolve([source.options().columns, source.state().columns, source.version()]);
    return { columns, visibleColumns: () => visible([columns()]) };
}

function createRowModels<TRow extends object>(source: ModelSource<TRow>, columns: () => Columns<TRow>): Omit<Models<TRow>, 'columns' | 'visibleColumns'> {
    const stage = (rows: Rows<TRow>, name: 'filtered' | 'sorted' | 'page'): Rows<TRow> => runRowStage(source.plugins, rows, name, source.table());

    const filtered = memo(([rows, cols, filters, search, server, useFilters]: readonly [Rows<TRow>, Columns<TRow>, ColumnFilters, string, boolean, boolean, number]) => {
        if (server) return stage(rows, 'filtered');
        const byColumn = useFilters ? applyColumnFilters(rows, cols, filters) : rows;
        return stage(applySearch(byColumn, cols, search), 'filtered');
    });
    const sorted = memo(([rows, cols, sorting, active]: readonly [Rows<TRow>, Columns<TRow>, readonly SortDescriptor[], boolean, number]) =>
        stage(active ? applySorting(rows, cols, sorting) : rows, 'sorted'),
    );
    const paging = memo(([total, page, pageSize, windowSize, enabled]: readonly [number, number, number, number, boolean]) => getPagination({ total, page, pageSize, windowSize, enabled }));
    const paged = memo(([rows, info, server]: readonly [Rows<TRow>, PaginationInfo, boolean, number]) => stage(server ? rows : paginate(rows, info), 'page'));

    const filteredRows = (): Rows<TRow> => {
        const { columnFilters, search, sorting } = source.state();
        const options = source.options();
        const server = source.server();
        const version = source.version();
        const cols = columns();
        const afterFilters = filtered([source.rows(), cols, columnFilters, search, server, options.columnFilter === true, version]);
        return sorted([afterFilters, cols, sorting, !server && options.sortable === true, version]);
    };
    const totalRows = (): number => (source.server() ? source.serverTotal() : filteredRows().length);
    const pagination = (): PaginationInfo => {
        const { page, pageSize } = source.state().pagination;
        const options = source.options();
        return paging([totalRows(), page, pageSize, options.pageWindowSize ?? DEFAULT_WINDOW_SIZE, options.pagination !== false]);
    };
    const pageRows = (): Rows<TRow> => paged([filteredRows(), pagination(), source.server(), source.version()]);

    return { filteredRows, totalRows, pagination, pageRows };
}

export function createModels<TRow extends object>(source: ModelSource<TRow>): Models<TRow> {
    const columnModels = createColumnModels(source);
    return { ...columnModels, ...createRowModels(source, columnModels.columns) };
}
