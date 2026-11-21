import { clearRegisteredPlugins, resetWarnings } from '@bhplugin/datatable-core/testing';
import type { ColumnDef, DataTablePlugin } from '@bhplugin/datatable-core';
import { flushPromises, mount } from '@vue/test-utils';
import type { VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import type { Component } from 'vue';
import BhDataTable from './BhDataTable.vue';
import type { BhDataTableExpose } from './composables/expose';
import { useDataTable } from './composables/use-data-table';

interface User {
    id: number;
    name: string;
    age: number;
    active: boolean;
    city: string;
}

const users: User[] = Array.from({ length: 25 }, (_, index) => ({
    id: index + 1,
    name: `User ${String(index + 1).padStart(2, '0')}`,
    age: 20 + (index % 10),
    active: index % 2 === 0,
    city: index % 3 === 0 ? 'Paris' : 'London',
}));

const columns: ColumnDef<User>[] = [
    { field: 'id', title: 'ID', type: 'number' },
    { field: 'name', title: 'Name' },
    { field: 'age', title: 'Age', type: 'number' },
    { field: 'active', title: 'Active', type: 'boolean' },
];

type Props = Record<string, unknown>;

const Table = BhDataTable as Component;

function render(props: Props = {}, slots: Record<string, unknown> = {}): VueWrapper {
    return mount(Table, { props: { rows: users, columns, rowKey: 'id', ...props }, slots, attachTo: document.body }) as VueWrapper;
}

const bodyRows = (wrapper: VueWrapper) => wrapper.findAll('tbody tr');
const firstCells = (wrapper: VueWrapper) => bodyRows(wrapper).map((row) => row.find('td').text());
const exposed = (wrapper: VueWrapper) => wrapper.vm as unknown as BhDataTableExpose<User>;

beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    clearRegisteredPlugins();
    resetWarnings();
    document.body.innerHTML = '';
});

describe('markup', () => {
    it('renders the v3 structure and classes', () => {
        const wrapper = render();
        expect(wrapper.classes()).toEqual(['bh-datatable']);
        expect(wrapper.find('.bh-table-responsive table').classes()).toEqual(['bh-table-striped', 'bh-table-hover']);
        expect(wrapper.findAll('thead th').map((th) => th.text())).toEqual(['ID', 'Name', 'Age', 'Active']);
        expect(bodyRows(wrapper)).toHaveLength(10);
        expect(wrapper.find('.bh-pagination-text').text()).toBe('Showing 1 to 10 of 25 entries');
        expect(wrapper.findAll('.bh-page-item').map((button) => button.classes().join(' '))).toEqual([
            'bh-page-item bh-first-page bh-disabled',
            'bh-page-item bh-previous-page bh-disabled',
            'bh-page-item bh-disabled bh-active',
            'bh-page-item',
            'bh-page-item',
            'bh-page-item bh-next-page',
            'bh-page-item bh-last-page',
        ]);
        expect(wrapper.find('.bh-pagesize').element).toHaveProperty('value', '10');
        expect(wrapper.html()).not.toContain('bh-plugin');
    });

    it('applies the skin props', () => {
        const wrapper = render({ striped: false, hover: false, bordered: true, compact: true });
        expect(wrapper.find('table').classes()).toEqual(['bh-table-bordered', 'bh-table-compact']);
    });

    it('renders every value as text, never as HTML', () => {
        const attack = '<img src=x onerror="alert(1)">';
        const wrapper = render({ rows: [{ id: 1, name: attack, age: 1, active: true, city: attack }], columns: [{ field: 'name', title: attack }], messages: { noData: attack } });
        expect(wrapper.find('img').exists()).toBe(false);
        expect(wrapper.find('tbody td').text()).toBe(attack);
        expect(wrapper.find('thead th').text()).toBe(attack);
    });

    it('shows the empty message, or the empty slot', () => {
        expect(render({ rows: [] }).find('tbody td').text()).toBe('No data available');
        expect(render({ rows: [] }).find('.bh-pagination').exists()).toBe(false);
        expect(
            render({ rows: [] }, { empty: () => 'Nothing here' })
                .find('tbody td')
                .text(),
        ).toBe('Nothing here');
        expect(render({ rows: [], selectable: true }).find('tbody td').attributes('colspan')).toBe('5');
    });

    it('uses cell and header slots, and the format function', () => {
        const wrapper = render(
            {
                columns: [
                    { field: 'name', title: 'Name' },
                    { field: 'age', title: 'Age', format: (value: unknown) => `${String(value)} years` },
                ],
            },
            { 'cell-name': (scope: { value: string; index: number }) => h('b', `${scope.value}!${String(scope.index)}`), 'header-name': () => 'Who' },
        );
        expect(wrapper.find('tbody td b').text()).toBe('User 01!0');
        expect(wrapper.findAll('tbody tr')[0]?.findAll('td')[1]?.text()).toBe('20 years');
        expect(wrapper.find('thead th').text()).toBe('Who');
    });

    it('adds sticky classes and repeats the header in the footer without filters', () => {
        const wrapper = render({ stickyHeader: true, stickyFirstColumn: true, selectable: true, cloneHeaderInFooter: true, columnFilter: true });
        expect(wrapper.find('thead').classes()).toContain('bh-sticky-header');
        expect(wrapper.find('.bh-table-responsive').attributes('style')).toContain('height: 500px');
        expect(wrapper.find('thead th').classes()).toEqual(['bh-checkbox-cell', 'bh-sticky-top', 'bh-sticky-col']);
        expect(wrapper.findAll('thead th')[1]?.classes()).toEqual(['bh-sticky-col', 'bh-sticky-offset']);
        expect(wrapper.findAll('tbody tr')[0]?.findAll('td')[1]?.classes()).toEqual(['bh-sticky-col', 'bh-sticky-offset']);
        expect(wrapper.find('tfoot').classes()).toContain('bh-sticky-footer');
        expect(wrapper.find('tfoot .bh-filter').exists()).toBe(false);
        expect(wrapper.findAll('thead .bh-filter')).toHaveLength(4);
    });

    it('applies row and cell classes', () => {
        const wrapper = render({ rowClass: (row: User) => (row.active ? 'on' : 'off'), cellClass: 'cell', selectRowOnClick: true });
        expect(bodyRows(wrapper)[0]?.classes()).toEqual(['on', 'bh-clickable']);
        expect(bodyRows(wrapper)[1]?.find('td').classes()).toEqual(['cell']);
    });

    it('translates texts', () => {
        const wrapper = render({ messages: { paginationInfo: '{0}-{1} / {2}', conditions: { contains: 'Contient' } }, columnFilter: true });
        expect(wrapper.find('.bh-pagination-text').text()).toBe('1-10 / 25');
    });
});

describe('paging and sorting', () => {
    it('changes page from the buttons and the page-size menu', async () => {
        const wrapper = render();
        await wrapper.findAll('.bh-page-item')[3]?.trigger('click');
        expect(firstCells(wrapper)[0]).toBe('11');
        expect(wrapper.emitted('pageChange')).toEqual([[2]]);
        expect(wrapper.emitted('update:page')).toEqual([[2]]);
        await wrapper.find('.bh-pagesize').setValue('20');
        expect(bodyRows(wrapper)).toHaveLength(20);
        expect(wrapper.emitted('pageSizeChange')).toEqual([[20]]);
        expect(wrapper.find('.bh-page-item.bh-active').text()).toBe('1');
        await wrapper.find('.bh-last-page').trigger('click');
        expect(wrapper.find('.bh-pagination-text').text()).toBe('Showing 21 to 25 of 25 entries');
    });

    it('follows v-model:page from the parent without echoing a page-change event', async () => {
        const wrapper = render({ page: 3 });
        expect(firstCells(wrapper)[0]).toBe('21');
        await wrapper.setProps({ page: 2 });
        expect(firstCells(wrapper)[0]).toBe('11');
        expect(wrapper.emitted('pageChange')).toBeUndefined();
        expect(wrapper.emitted('stateChange')).toHaveLength(1);
        await wrapper.setProps({ page: 99 });
        expect(wrapper.emitted('update:page')?.at(-1)).toEqual([3]);
    });

    it('sorts from the header, keeping the page, and sets aria-sort', async () => {
        const wrapper = render({ sortable: true, page: 2 });
        const header = wrapper.findAll('thead th')[0];
        await header?.find('.bh-header-cell').trigger('click');
        await header?.find('.bh-header-cell').trigger('click');
        expect(firstCells(wrapper)[0]).toBe('15');
        expect(header?.attributes('aria-sort')).toBe('descending');
        expect(header?.find('polygon.bh-active').attributes('points')).toBe('7,12.25 10.89,7.75 3.11,7.75 ');
        expect(wrapper.emitted('sortChange')?.at(-1)).toEqual([[{ field: 'id', direction: 'desc' }]]);
        await header?.find('.bh-header-cell').trigger('keydown', { key: 'Enter' });
        expect(header?.attributes('aria-sort')).toBe('ascending');
    });

    it('does not sort when sorting is off', async () => {
        const wrapper = render();
        expect(wrapper.find('.bh-sort').exists()).toBe(false);
        await wrapper.find('thead .bh-header-cell').trigger('click');
        expect(wrapper.emitted('sortChange')).toBeUndefined();
    });
});

describe('filters and search', () => {
    it('filters after typing stops, and goes back to page 1', async () => {
        vi.useFakeTimers();
        const wrapper = render({ columnFilter: true, page: 2 });
        await wrapper.findAll('thead input')[1]?.setValue(' user 0 ');
        expect(wrapper.emitted('filterChange')).toBeUndefined();
        vi.advanceTimersByTime(300);
        await nextTick();
        expect(bodyRows(wrapper)).toHaveLength(9);
        expect(wrapper.emitted('filterChange')?.[0]).toEqual([{ name: { condition: 'contains', value: 'user 0' } }]);
        expect(wrapper.emitted('pageChange')).toBeUndefined();
    });

    it('filters numbers and booleans', async () => {
        vi.useFakeTimers();
        const wrapper = render({ columnFilter: true });
        await wrapper.findAll('thead input')[0]?.setValue('5');
        vi.advanceTimersByTime(300);
        await nextTick();
        expect(firstCells(wrapper)).toEqual(['5']);
        await wrapper.findAll('thead input')[0]?.setValue('');
        vi.advanceTimersByTime(300);
        await nextTick();
        await wrapper.find('thead select').setValue('false');
        expect(bodyRows(wrapper)).toHaveLength(10);
        expect(wrapper.find('.bh-pagination-text').text()).toBe('Showing 1 to 10 of 12 entries');
    });

    it('picks a condition from the menu and closes it with Escape', async () => {
        const wrapper = render({ columnFilter: true });
        const button = wrapper.findAll('thead .bh-filter button')[1];
        await button?.trigger('click');
        const items = wrapper.findAll('.bh-filter-menu button');
        expect(items.map((item) => item.text())).toEqual(['No filter', 'Contain', 'Not contain', 'Equal', 'Not equal', 'Starts with', 'Ends with', 'Is null', 'Not null']);
        expect(wrapper.find('.bh-filter-menu button.bh-active').text()).toBe('Contain');
        expect(button?.attributes('aria-expanded')).toBe('true');
        await items[7]?.trigger('click');
        expect(wrapper.find('.bh-filter-menu').exists()).toBe(false);
        expect(wrapper.find('tbody td').text()).toBe('No data available');
        await button?.trigger('click');
        await wrapper.find('.bh-filter-menu').trigger('keydown', { key: 'Escape' });
        expect(wrapper.find('.bh-filter-menu').exists()).toBe(false);
        expect(document.activeElement).toBe(button?.element);
    });

    it('closes the menu on a click elsewhere and moves through items with the arrow keys', async () => {
        const wrapper = render({ columnFilter: true });
        await wrapper.findAll('thead .bh-filter button')[0]?.trigger('click');
        await nextTick();
        expect(document.activeElement?.textContent.trim()).toBe('Equal');
        await wrapper.find('.bh-filter-menu').trigger('keydown', { key: 'ArrowDown' });
        expect(document.activeElement?.textContent.trim()).toBe('Not equal');
        await wrapper.find('.bh-filter-menu').trigger('keydown', { key: 'ArrowUp' });
        await wrapper.find('.bh-filter-menu').trigger('keydown', { key: 'ArrowUp' });
        expect(document.activeElement?.textContent.trim()).toBe('No filter');
        document.body.click();
        await nextTick();
        expect(wrapper.find('.bh-filter-menu').exists()).toBe(false);
    });

    it('searches from the search prop without echoing search-change', async () => {
        const wrapper = render();
        await wrapper.setProps({ search: 'user 2' });
        expect(firstCells(wrapper)).toEqual(['20', '21', '22', '23', '24', '25']);
        expect(wrapper.emitted('searchChange')).toBeUndefined();
        expect(wrapper.emitted('stateChange')?.[0]?.[0]).toMatchObject({ change: { reason: 'search', source: 'api' } });
    });

    it('accepts v-model:column-filters and v-model:sorting from the parent', async () => {
        const wrapper = render({ sortable: true, columnFilter: true, columnFilters: { age: { condition: 'equals', value: 20 }, city: { condition: 'equals', value: 'Paris' } } });
        // `city` isn't one of the table's columns, so its filter is dropped.
        expect(wrapper.find('.bh-pagination-text').text()).toBe('Showing 1 to 3 of 3 entries');
        await wrapper.setProps({ sorting: [{ field: 'id', direction: 'desc' }] });
        expect(firstCells(wrapper)).toEqual(['21', '11', '1']);
        await wrapper.setProps({ columnFilters: {} });
        expect(wrapper.find('.bh-pagination-text').text()).toBe('Showing 1 to 10 of 25 entries');
    });
});

describe('selection', () => {
    it('selects rows and the whole page, with the three header states', async () => {
        const wrapper = render({ selectable: true });
        const header = wrapper.find('thead input').element as HTMLInputElement;
        await wrapper.findAll('tbody input')[0]?.setValue(true);
        expect(header.indeterminate).toBe(true);
        expect(wrapper.emitted('selectionChange')?.[0]?.[0]).toMatchObject({ selection: [1] });
        expect(wrapper.emitted('update:selection')?.[0]).toEqual([[1]]);
        await wrapper.find('thead input').setValue(true);
        expect(header.checked).toBe(true);
        expect(header.indeterminate).toBe(false);
        expect(exposed(wrapper).getSelectedRows()).toHaveLength(10);
        await wrapper.find('thead input').setValue(false);
        expect(exposed(wrapper).getSelectedRows()).toHaveLength(0);
        expect(wrapper.find('thead input').attributes('aria-label')).toBe('Select all rows on this page');
    });

    it('toggles a row on click when selectRowOnClick is on, and sends row events', async () => {
        const wrapper = render({ selectable: true, selectRowOnClick: true });
        await bodyRows(wrapper)[2]?.trigger('click');
        await bodyRows(wrapper)[2]?.trigger('dblclick');
        expect(
            exposed(wrapper)
                .getSelectedRows()
                .map((row) => row.id),
        ).toEqual([3]);
        expect(wrapper.emitted('rowClick')?.[0]?.[0]).toMatchObject({ id: 3 });
        expect(wrapper.emitted('rowDblclick')?.[0]?.[0]).toMatchObject({ id: 3 });
    });

    it('clears the selection when the page changes, unless preserveSelection is on', async () => {
        const wrapper = render({ selectable: true, selection: [1, 2] });
        expect(exposed(wrapper).getSelectedRows()).toHaveLength(2);
        await wrapper.find('.bh-next-page').trigger('click');
        expect(exposed(wrapper).getSelectedRows()).toHaveLength(0);
        const kept = render({ selectable: true, selection: [1, 2], preserveSelection: true });
        await kept.find('.bh-next-page').trigger('click');
        expect(exposed(kept).getSelectedRows()).toHaveLength(2);
    });
});

describe('exposed methods', () => {
    it('resets, reads rows and manages the column layout', async () => {
        const wrapper = render({ sortable: true });
        const table = exposed(wrapper);
        await wrapper.find('.bh-next-page').trigger('click');
        table.reset();
        await nextTick();
        expect(firstCells(wrapper)[0]).toBe('1');
        expect(wrapper.emitted('reset')).toHaveLength(1);
        expect(table.getPageRows()).toHaveLength(10);
        expect(table.getFilteredRows()).toHaveLength(25);
        expect(table.getColumnFilters()).toEqual({});
        table.setColumnState({ visibility: { age: false }, order: ['name'] });
        await nextTick();
        expect(wrapper.findAll('thead th').map((th) => th.text())).toEqual(['Name', 'ID', 'Active']);
        expect(table.getColumnState().order).toEqual(['name']);
        expect(wrapper.emitted('columnsChange')).toHaveLength(1);
        table.resetColumns();
        await nextTick();
        expect(wrapper.findAll('thead th')).toHaveLength(4);
        table.setSelection([3]);
        table.toggleRow(users[3]!);
        expect(table.isSelected(users[2]!)).toBe(true);
        table.selectPage();
        expect(table.getSelectedRows()).toHaveLength(10);
        table.clearSelection();
        expect(table.getSelectedRows()).toHaveLength(0);
    });

    it('downloads CSV with a byte order mark and a safe file name', async () => {
        const createObjectURL = vi.fn((_blob: Blob) => 'blob:csv');
        const revokeObjectURL = vi.fn();
        vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
        const wrapper = render();
        expect(exposed(wrapper).toCsv().split('\r\n')[0]).toBe('ID,Name,Age,Active');
        exposed(wrapper).exportCsv({ filename: '../users' });
        expect(click).toHaveBeenCalledTimes(1);
        const blob = createObjectURL.mock.calls[0]![0];
        expect(blob.type).toBe('text/csv;charset=utf-8');
        const text = await blob.text();
        expect(text.charCodeAt(0)).toBe(0xfeff);
        expect(text.slice(1)).toMatch(/^ID,Name/);
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:csv');
        vi.unstubAllGlobals();
    });

    it('warns once for Pro options and methods without Pro', async () => {
        const warn = vi.mocked(console.warn);
        const wrapper = render({ resizableColumns: true, excelExportButton: true });
        await exposed(wrapper).exportExcel();
        const messages = warn.mock.calls.map((call) => String(call[0]));
        expect(messages.some((text) => text.includes('resizableColumns'))).toBe(true);
        expect(messages.some((text) => text.includes('excelExportButton'))).toBe(true);
        expect(messages.some((text) => text.includes('exportExcel()'))).toBe(true);
    });
});

describe('server mode', () => {
    it('asks for data, shows the loader at once and replaces the rows', async () => {
        const page = users.slice(0, 10);
        const wrapper = render({ mode: 'server', rows: page, totalRows: 25 });
        await wrapper.find('.bh-next-page').trigger('click');
        expect(wrapper.emitted('stateChange')?.[0]?.[0]).toMatchObject({ change: { reason: 'page' }, state: { pagination: { page: 2 } } });
        expect(wrapper.find('.bh-loader-overlay').exists()).toBe(true);
        expect(wrapper.find('.bh-pagination').classes()).toContain('bh-loading');
        await wrapper.setProps({ rows: users.slice(10, 20) });
        expect(wrapper.find('.bh-loader-overlay').exists()).toBe(false);
        expect(firstCells(wrapper)[0]).toBe('11');
        expect(wrapper.find('.bh-pagination-text').text()).toBe('Showing 11 to 20 of 25 entries');
    });

    it('shows skeleton rows while loading with no rows', () => {
        const wrapper = render({ mode: 'server', rows: [], loading: true, skeletonRowCount: 3 });
        expect(wrapper.findAll('tr.bh-skeleton-row')).toHaveLength(3);
        expect(wrapper.findAll('.bh-skeleton-box')).toHaveLength(12);
        expect(wrapper.find('.bh-table-responsive').classes()).toContain('bh-loading');
    });

    it('loads pages from dataSource', async () => {
        const dataSource = vi.fn((query: { offset: number; pageSize: number }) => Promise.resolve({ rows: users.slice(query.offset, query.offset + query.pageSize), total: users.length }));
        const wrapper = render({ rows: undefined, dataSource });
        exposed(wrapper).refresh();
        await flushPromises();
        expect(firstCells(wrapper)[0]).toBe('1');
        await wrapper.find('.bh-next-page').trigger('click');
        await flushPromises();
        expect(firstCells(wrapper)[0]).toBe('11');
        expect(dataSource).toHaveBeenCalledTimes(2);
    });

    it('reports a dataSource failure', async () => {
        const wrapper = render({ rows: undefined, dataSource: () => Promise.reject(new Error('down')) });
        exposed(wrapper).refresh();
        await flushPromises();
        expect(wrapper.emitted('dataError')?.[0]?.[0]).toBeInstanceOf(Error);
    });
});

describe('reactivity', () => {
    it('picks up rows and columns changed in place', async () => {
        const rows = ref(users.slice(0, 3));
        const cols = ref<ColumnDef<User>[]>([
            { field: 'id', title: 'ID' },
            { field: 'name', title: 'Name' },
        ]);
        const Host = defineComponent({ setup: () => () => h(Table, { rows: rows.value, columns: cols.value, rowKey: 'id' }) });
        const wrapper = mount(Host);
        rows.value.push(users[10]!);
        await nextTick();
        expect(wrapper.findAll('tbody tr')).toHaveLength(4);
        (cols.value[1] as { hidden?: boolean }).hidden = true;
        await nextTick();
        expect(wrapper.findAll('thead th')).toHaveLength(1);
    });
});

describe('plugins', () => {
    it('renders mount points only for the hooks plugins have, and cleans up', () => {
        const cleanup = vi.fn();
        const plugin: DataTablePlugin<User> = {
            name: 'demo',
            mount: {
                toolbar: (element) => {
                    element.textContent = 'tools';
                    return cleanup;
                },
                overlay: () => cleanup,
                headerCell: (element, column) => {
                    element.textContent = `[${column.field}]`;
                    return cleanup;
                },
            },
            transformColumns: (cols) => cols.map((column) => ({ ...column, headerAttrs: { 'data-x': column.field }, cellAttrs: { class: 'from-plugin' } })),
        };
        const wrapper = render({ plugins: [plugin], cloneHeaderInFooter: true });
        expect(wrapper.find('.bh-plugin-toolbar > [data-bh-plugin="demo"]').text()).toBe('tools');
        expect(wrapper.find('.bh-plugin-overlay[data-bh-plugin="demo"]').exists()).toBe(true);
        expect(wrapper.findAll('thead .bh-plugin-header').map((span) => span.text())).toEqual(['[id]', '[name]', '[age]', '[active]']);
        expect(wrapper.find('tfoot .bh-plugin-header').exists()).toBe(false);
        expect(wrapper.find('thead th').attributes('data-x')).toBe('id');
        expect(wrapper.find('tbody td').classes()).toContain('from-plugin');
        wrapper.unmount();
        expect(cleanup).toHaveBeenCalledTimes(6);
    });

    it('keeps the table working when a plugin fails to mount', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const wrapper = render({
            plugins: [
                {
                    name: 'broken',
                    mount: {
                        toolbar: () => {
                            throw new Error('boom');
                        },
                    },
                },
            ],
        });
        expect(bodyRows(wrapper)).toHaveLength(10);
        expect(error).toHaveBeenCalled();
        wrapper.unmount();
    });
});

describe('useDataTable', () => {
    it('gives reactive views for custom markup', async () => {
        const Headless = defineComponent({
            setup() {
                const { table, rows, pagination } = useDataTable<User>({ rows: users, columns, rowKey: 'id' });
                return () =>
                    h('div', [
                        h('span', { class: 'info' }, `${String(pagination.value.page)}/${String(pagination.value.maxPage)}`),
                        h('button', {
                            onClick: () => {
                                table.setPage(2);
                            },
                        }),
                        ...rows.value.map((row) => h('p', row.name)),
                    ]);
            },
        });
        const wrapper = mount(Headless);
        expect(wrapper.find('.info').text()).toBe('1/3');
        await wrapper.find('button').trigger('click');
        expect(wrapper.find('.info').text()).toBe('2/3');
        expect(wrapper.find('p').text()).toBe('User 11');
        wrapper.unmount();
    });
});
