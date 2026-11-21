import { BhDataTable } from '@bhplugin/vue3-datatable';
import type { ColumnDef } from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/style.css';
import { createApp, h } from 'vue';
import type { Component } from 'vue';
import { users } from '../data';
import type { User } from '../data';
import { currentScenario } from './scenarios';

const { scenario: s } = currentScenario();

const columns: ColumnDef<User>[] = [
    { field: 'id', title: 'ID', type: 'number' },
    { field: 'name', title: 'Name' },
    { field: 'email', title: 'Email' },
    { field: 'age', title: 'Age', type: 'number' },
    { field: 'dob', title: 'Birthday', type: 'date' },
    { field: 'isActive', title: 'Active', type: 'boolean' },
];

createApp({
    render: () =>
        h(BhDataTable as Component, {
            rows: s.rows === 'empty' ? [] : users,
            columns,
            rowKey: 'id',
            striped: s.striped !== false,
            hover: s.hover !== false,
            bordered: s.bordered === true,
            compact: s.compact === true,
            selectable: s.selectable === true,
            sortable: s.sortable === true,
            columnFilter: s.columnFilter === true,
            stickyHeader: s.stickyHeader === true,
            stickyFirstColumn: s.stickyFirstColumn === true,
            cloneHeaderInFooter: s.cloneHeaderInFooter === true,
            loading: s.loading === true,
            pagination: s.pagination !== false,
            page: s.page ?? 1,
            sorting: s.sort ? [s.sort] : [],
            height: '400px',
        }),
}).mount('#app');
