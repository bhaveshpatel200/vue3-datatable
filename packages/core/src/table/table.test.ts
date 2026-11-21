import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ColumnDef } from '../features/columns';
import { clearRegisteredPlugins, PLUGIN_API_VERSION, registerPlugins, resetWarnings } from '../kernel';
import { createDataTable } from './create-data-table';
import type { DataTableEvents, DataTableOptions, DataTablePlugin, DataTableQuery } from './types';

interface User {
    id: number;
    name: string;
    age: number;
    city: string;
}

const users: User[] = Array.from({ length: 25 }, (_, index) => ({
    id: index + 1,
    name: `User ${String(index + 1).padStart(2, '0')}`,
    age: 20 + (index % 10),
    city: index % 2 === 0 ? 'Paris' : 'London',
}));

const columns: ColumnDef<User>[] = [{ field: 'id', type: 'number' }, { field: 'name', title: 'Name' }, { field: 'age', type: 'number' }, { field: 'city' }];

const EVENT_NAMES = ['stateChange', 'pageChange', 'pageSizeChange', 'sortChange', 'filterChange', 'searchChange', 'selectionChange', 'reset'] as const;

function setup(options: Partial<DataTableOptions<User>> = {}) {
    const table = createDataTable<User>({ rows: users, columns, rowKey: 'id', sortable: true, columnFilter: true, ...options });
    const events: (keyof DataTableEvents<User>)[] = [];
    for (const name of EVENT_NAMES) {
        table.on(name, () => {
            events.push(name);
        });
    }
    const clearEvents = (): void => {
        events.length = 0;
    };
    return { table, events, clearEvents };
}

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
    clearRegisteredPlugins();
    resetWarnings();
    vi.restoreAllMocks();
});

describe('client mode', () => {
    it('pages, filters, searches and sorts in the browser', () => {
        const { table } = setup();
        expect(table.getPageRows().map((user) => user.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
        expect(table.getPagination()).toMatchObject({ page: 1, maxPage: 3, start: 1, end: 10 });

        table.setFilter('city', { value: 'london' });
        expect(table.getTotalRows()).toBe(12);

        table.setSearch('User 2');
        expect(table.getFilteredRows().map((user) => user.id)).toEqual([20, 22, 24]);

        table.toggleSort('id');
        table.toggleSort('id');
        expect(table.getPageRows().map((user) => user.id)).toEqual([24, 22, 20]);
    });

    it('ignores column filters and sorting when they are switched off (as in v3)', () => {
        const { table } = setup({
            sortable: false,
            columnFilter: false,
            initialState: { sorting: [{ field: 'id', direction: 'desc' }], columnFilters: { city: { condition: 'equals', value: 'Paris' } } },
        });
        expect(table.getTotalRows()).toBe(25);
        expect(table.getPageRows()[0]?.id).toBe(1);
        table.toggleSort('id');
        expect(table.getState().sorting).toEqual([{ field: 'id', direction: 'desc' }]);
    });

    it('identifies rows by position without a row key', () => {
        const { table } = setup({ rowKey: undefined });
        const third = users[2];
        expect(third && table.getRowId(third)).toBe(2);
    });

    it('accepts a row key function', () => {
        const { table } = setup({ rowKey: (user) => `user-${user.id}` });
        expect(table.getRowId(users[0]!)).toBe('user-1');
    });
});

describe('event rules (as in v3)', () => {
    it('sorting keeps the current page', () => {
        const { table, events, clearEvents } = setup();
        table.setPage(2);
        clearEvents();
        table.toggleSort('age', 'user');
        expect(table.getState().pagination.page).toBe(2);
        expect(events).toEqual(['sortChange', 'stateChange']);
    });

    it('filters, search and page size go back to page 1 without a pageChange event', () => {
        const { table, events, clearEvents } = setup();
        const changes = [
            () => {
                table.setFilter('city', { value: 'paris' });
            },
            () => {
                table.setSearch('User');
            },
            () => {
                table.setPageSize(20);
            },
        ];
        for (const change of changes) {
            table.setPage(2);
            clearEvents();
            change();
            expect(table.getState().pagination.page).toBe(1);
            expect(events).not.toContain('pageChange');
        }
    });

    it('sends pageChange only when the page really changes', () => {
        const { table, events } = setup();
        table.setPage(1);
        table.setPage(99);
        expect(table.getState().pagination.page).toBe(3);
        expect(events).toEqual(['pageChange', 'stateChange']);
    });

    it('reset sends only reset and stateChange, and restores the starting state', () => {
        const { table, events, clearEvents } = setup({ initialState: { pagination: { page: 1, pageSize: 5 } } });
        table.setSearch('User 1');
        table.setPageSize(20);
        table.toggleSort('name');
        clearEvents();
        table.reset();
        expect(events).toEqual(['reset', 'stateChange']);
        expect(table.getState()).toMatchObject({ search: '', sorting: [], pagination: { page: 1, pageSize: 5 } });
    });

    it('marks who made each change', () => {
        const { table } = setup();
        const handler = vi.fn();
        table.on('stateChange', handler);
        table.setPage(2, 'user');
        expect(handler).toHaveBeenCalledWith(expect.objectContaining({ change: { reason: 'page', source: 'user' } }));
    });
});

describe('selection', () => {
    it('has three states and clears on page change by default', () => {
        const { table } = setup();
        expect(table.getSelectAllState()).toBe(false);
        table.toggleRow(users[0]!, 'user');
        expect(table.getSelectAllState()).toBeNull();
        table.selectPage(true, 'user');
        expect(table.getSelectAllState()).toBe(true);
        expect(table.getSelectedRows()).toHaveLength(10);
        table.setPage(2);
        expect(table.getState().selection).toEqual([]);
    });

    it('keeps selection across pages when asked', () => {
        const { table } = setup({ preserveSelection: true });
        table.selectPage(true);
        table.setPage(2);
        table.selectPage(true);
        expect(table.getSelectedRows()).toHaveLength(20);
        expect(table.isSelected(users[0]!)).toBe(true);
    });

    it('sends selectionChange with the selected rows', () => {
        const { table } = setup();
        const handler = vi.fn();
        table.on('selectionChange', handler);
        table.toggleRow(users[1]!, 'user');
        expect(handler).toHaveBeenCalledWith({ selection: [2], rows: [users[1]], source: 'user' });
    });

    it('clears silently when new rows arrive', () => {
        const { table, events, clearEvents } = setup();
        table.selectPage(true);
        clearEvents();
        table.setOptions({ rows: users.slice(0, 5) });
        expect(table.getState().selection).toEqual([]);
        expect(events).toEqual([]);
    });
});

describe('server mode', () => {
    it('shows the rows it is given without filtering, sorting or slicing', () => {
        const { table } = setup({ mode: 'server', rows: users.slice(0, 3), totalRows: 120 });
        table.setFilter('city', { value: 'nowhere' });
        table.toggleSort('id');
        table.toggleSort('id');
        expect(table.getPageRows().map((user) => user.id)).toEqual([1, 2, 3]);
        expect(table.getPagination()).toMatchObject({ maxPage: 12 });
    });

    it('loads pages from a dataSource and keeps only the newest response', async () => {
        const queries: DataTableQuery[] = [];
        const table = createDataTable<User>({
            columns,
            rowKey: 'id',
            sortable: true,
            dataSource: (query) => {
                queries.push(query);
                return Promise.resolve({ rows: users.slice(query.offset, query.offset + query.pageSize), total: users.length });
            },
        });
        const loading = vi.fn();
        table.on('loadingChange', loading);

        table.refresh();
        expect(table.isLoading()).toBe(true);
        await flush();
        expect(table.isLoading()).toBe(false);
        expect(table.getTotalRows()).toBe(25);

        table.setPage(3);
        await flush();
        expect(queries.at(-1)).toMatchObject({ page: 3, offset: 20 });
        expect(table.getPageRows().map((user) => user.id)).toEqual([21, 22, 23, 24, 25]);
        expect(loading).toHaveBeenCalledWith({ loading: true });
    });

    it('reports a dataSource that returns something invalid', async () => {
        const table = createDataTable<User>({ columns, dataSource: () => Promise.resolve({ rows: 'nope', total: -1 } as never) });
        const error = vi.fn();
        table.on('dataError', error);
        table.refresh();
        await flush();
        expect(error).toHaveBeenCalledTimes(1);
        expect(table.getRows()).toEqual([]);
    });
});

describe('plugins', () => {
    it('runs app-wide plugins and the table’s own', () => {
        const everyOther: DataTablePlugin<User> = {
            name: 'every-other',
            transformRows: (rows, stage) => (stage === 'filtered' ? rows.filter((user) => user.id % 2 === 0) : rows),
        };
        registerPlugins([
            {
                name: 'shout',
                transformColumns: (cols: readonly { title: string }[]) => cols.map((column) => ({ ...column, title: column.title.toUpperCase() })),
            },
        ]);
        const { table } = setup({ plugins: [everyOther] });
        expect(table.getColumns()[1]?.title).toBe('NAME');
        expect(table.getTotalRows()).toBe(12);
    });

    it('lets a table plugin replace an app-wide plugin with the same name', () => {
        registerPlugins([{ name: 'p', transformRows: () => [] }]);
        const { table } = setup({ plugins: [{ name: 'p' }] });
        expect(table.getTotalRows()).toBe(25);
    });

    it('ignores plugins built for another API version', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        registerPlugins([{ name: 'old', transformRows: () => [] }], PLUGIN_API_VERSION + 1);
        expect(setup().table.getTotalRows()).toBe(25);
    });

    it('starts and stops plugins, and survives one that throws', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const cleanup = vi.fn();
        const { table } = setup({
            plugins: [
                { name: 'ok', setup: () => cleanup },
                {
                    name: 'broken',
                    setup: () => {
                        throw new Error('boom');
                    },
                },
            ],
        });
        expect(error).toHaveBeenCalledTimes(1);
        table.destroy();
        expect(cleanup).toHaveBeenCalledTimes(1);
    });

    it('calls plugin methods and warns when Pro is missing', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const { table } = setup({
            plugins: [{ name: 'tools', api: { resetColumns: (caller: unknown, label: string) => (caller === table ? `done ${label}` : 'wrong table') } }],
            proFeatures: ['columnChooser'],
        });
        expect(table.callPluginApi('resetColumns', 'now')).toBe('done now');
        expect(table.callPluginApi('exportExcel')).toBeUndefined();
        expect(warn).toHaveBeenCalledTimes(2);
        expect(String(warn.mock.calls[0]?.[0])).toContain('columnChooser');
    });

    it('recomputes after invalidate()', () => {
        let keep = true;
        const { table } = setup({ plugins: [{ name: 'toggle', transformRows: (rows) => (keep ? rows : []) }] });
        expect(table.getTotalRows()).toBe(25);
        keep = false;
        table.invalidate();
        expect(table.getTotalRows()).toBe(0);
    });
});

describe('untrusted state and export', () => {
    it('validates the starting state', () => {
        const hostile: unknown = JSON.parse(
            '{"pagination":{"page":-4,"pageSize":"all"},"sorting":[{"field":"__proto__","direction":"asc"}],"columnFilters":{"name":{"condition":"contains","value":{"$gt":""}}},"search":42,"selection":[1,{"x":1}]}',
        );
        const { table } = setup({ initialState: hostile as DataTableOptions<User>['initialState'] });
        expect(table.getState()).toMatchObject({ pagination: { page: 1, pageSize: 10 }, sorting: [], search: '', selection: [1] });
        expect({ ...table.getState().columnFilters }).toEqual({});
    });

    it('exports filtered rows from every page, or only the selected ones', () => {
        const { table } = setup();
        table.setFilter('city', { value: 'paris' });
        expect(table.toCsv().split('\r\n')).toHaveLength(14);
        table.toggleRow(users[0]!);
        expect(table.toCsv({ onlySelected: true, includeHeader: false })).toBe('1,User 01,20,Paris');
    });

    it('saves and validates the column layout', () => {
        const { table } = setup();
        const handler = vi.fn();
        table.on('columnsChange', handler);
        table.setColumnLayout({ order: ['city'], visibility: { age: false }, widths: { name: 1e9 } });
        expect(table.getVisibleColumns().map((column) => column.field)).toEqual(['city', 'id', 'name']);
        expect({ ...table.getState().columns.widths }).toEqual({});
        table.setColumnLayout({ order: ['city'] });
        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('gives each column its filter and conditions', () => {
        const { table } = setup();
        expect(table.getFilter('age')).toEqual({ condition: 'equals' });
        expect(table.getFilterConditions('name')).toContain('startsWith');
    });

    it('replaces every column filter at once, validating the input', () => {
        const { table, events } = setup();
        table.setPage(2);
        table.setColumnFilters({ city: { condition: 'equals', value: 'Paris' }, nope: { condition: 'equals', value: 1 }, age: { condition: 'bogus' } } as never);
        expect(table.getState().columnFilters).toEqual({ city: { condition: 'equals', value: 'Paris' } });
        expect(table.getPagination().page).toBe(1);
        expect(events.filter((name) => name === 'filterChange')).toHaveLength(1);
        table.setColumnFilters({ city: { condition: 'equals', value: 'Paris' } });
        expect(events.filter((name) => name === 'filterChange')).toHaveLength(1);
    });

    it('lists its plugins', () => {
        const plugin: DataTablePlugin<User> = { name: 'local' };
        const { table } = setup({ plugins: [plugin] });
        expect(table.getPlugins()).toEqual([plugin]);
    });

    it('reads plugin options safely', () => {
        const { table } = setup({ pluginOptions: { excelExport: { filename: 'a' } } });
        expect(table.getPluginOption('excelExport')).toEqual({ filename: 'a' });
        expect(table.getPluginOption('__proto__')).toBeUndefined();
        expect(setup().table.getPluginOption('excelExport')).toBeUndefined();
    });

    it('applies saved column widths in pixels', () => {
        const { table } = setup();
        table.setColumnLayout({ widths: { name: 180 } });
        expect(table.getColumns().find((column) => column.field === 'name')?.width).toBe('180px');
    });

    it('reads cell values and the Pro options that are turned on', () => {
        const { table } = setup({ proFeatures: ['resizableColumns'] });
        const first = users[0];
        expect(first && table.getCellValue(first, 'name')).toBe('User 01');
        expect(first && table.getCellValue(first, '__proto__')).toBeUndefined();
        expect(table.hasFeature('resizableColumns')).toBe(true);
        expect(table.hasFeature('columnChooser')).toBe(false);
        table.setOptions({ proFeatures: ['columnChooser'] });
        expect(table.hasFeature('columnChooser')).toBe(true);
    });

    it('notifies subscribers and stops after destroy', () => {
        const { table } = setup();
        const listener = vi.fn();
        table.subscribe(listener);
        table.setPage(2);
        table.destroy();
        table.setPage(3);
        expect(listener).toHaveBeenCalledTimes(1);
    });
});
