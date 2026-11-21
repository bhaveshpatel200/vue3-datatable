import { createApp, h } from 'vue';
import type { Component } from 'vue';
import Vue3Datatable from 'v3-datatable';
import 'v3-datatable/dist/style.css';
import { users } from '../data';
import { currentScenario } from './scenarios';

// v3's published types point at .vue files that plain TypeScript can't read.
const V3 = Vue3Datatable as unknown as Component;
const { scenario: s } = currentScenario();
const skin = [s.striped === false ? '' : 'bh-table-striped', s.hover === false ? '' : 'bh-table-hover', s.bordered ? 'bh-table-bordered' : '', s.compact ? 'bh-table-compact' : '']
    .filter(Boolean)
    .join(' ');

const columns = [
    { field: 'id', title: 'ID', type: 'number', isUnique: true },
    { field: 'name', title: 'Name' },
    { field: 'email', title: 'Email' },
    { field: 'age', title: 'Age', type: 'number' },
    { field: 'dob', title: 'Birthday', type: 'date' },
    { field: 'isActive', title: 'Active', type: 'bool' },
];

createApp({
    render: () =>
        h(V3, {
            rows: s.rows === 'empty' ? [] : users,
            columns,
            skin,
            hasCheckbox: s.selectable === true,
            sortable: s.sortable === true,
            columnFilter: s.columnFilter === true,
            stickyHeader: s.stickyHeader === true,
            stickyFirstColumn: s.stickyFirstColumn === true,
            cloneHeaderInFooter: s.cloneHeaderInFooter === true,
            loading: s.loading === true,
            pagination: s.pagination !== false,
            page: s.page ?? 1,
            sortColumn: s.sort?.field ?? '',
            sortDirection: s.sort?.direction ?? 'asc',
            height: '400px',
        }),
}).mount('#app');
