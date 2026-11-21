<script setup lang="ts">
import { BhDataTable } from '@bhplugin/vue3-datatable';
import type { BhDataTableExpose, ColumnDef, DataSource, RowId, SortDescriptor } from '@bhplugin/vue3-datatable';
import { reactive, ref, useTemplateRef } from 'vue';
import { fakeApi, users } from './data';
import type { User } from './data';

const columns: ColumnDef<User>[] = [
    { field: 'id', title: 'ID', type: 'number', width: '90px' },
    { field: 'name', title: 'Name' },
    { field: 'email', title: 'Email' },
    { field: 'age', title: 'Age', type: 'number' },
    { field: 'dob', title: 'Birthday', type: 'date' },
    { field: 'isActive', title: 'Active', type: 'boolean' },
    { field: 'address.city', title: 'City' },
];

const options = reactive({
    sortable: true,
    columnFilter: true,
    selectable: true,
    striped: true,
    hover: true,
    bordered: false,
    compact: false,
    stickyHeader: false,
    stickyFirstColumn: false,
    cloneHeaderInFooter: false,
    loading: false,
    dark: false,
});
const search = ref('');
const page = ref(1);
const selection = ref<readonly RowId[]>([]);
const sorting = ref<readonly SortDescriptor[]>([]);
const table = useTemplateRef<BhDataTableExpose<User>>('table');
const lastEvent = ref('');

const serverSource: DataSource<User> = (query, { signal }) => fakeApi(query, signal);
const serverSearch = ref('');
</script>

<template>
    <main class="page">
        <h1>BhDataTable v4 playground</h1>
        <p class="note">Source from <code>packages/vue</code> and <code>packages/styles</code>. Compare with v3: <a href="/compare/v4.html">v4 page</a> · <a href="/compare/v3.html">v3 page</a>.</p>

        <section>
            <h2>Client mode</h2>
            <div class="controls">
                <label v-for="(_, key) in options" :key="key"><input v-model="options[key]" type="checkbox" /> {{ key }}</label>
            </div>
            <div class="controls">
                <input v-model="search" type="search" placeholder="Search…" />
                <button type="button" @click="table?.reset()">Reset</button>
                <button type="button" @click="table?.exportCsv({ filename: 'users' })">Export CSV</button>
                <button type="button" @click="table?.exportCsv({ filename: 'selected', onlySelected: true })">Export selected</button>
                <button type="button" @click="table?.setColumnState({ visibility: { email: false } })">Hide email</button>
                <button type="button" @click="table?.resetColumns()">Reset columns</button>
            </div>
            <BhDataTable
                ref="table"
                v-model:page="page"
                v-model:selection="selection"
                v-model:sorting="sorting"
                :search="search"
                :rows="users"
                :columns="columns"
                row-key="id"
                :class="{ 'bh-theme-dark': options.dark }"
                :sortable="options.sortable"
                :column-filter="options.columnFilter"
                :selectable="options.selectable"
                :striped="options.striped"
                :hover="options.hover"
                :bordered="options.bordered"
                :compact="options.compact"
                :sticky-header="options.stickyHeader"
                :sticky-first-column="options.stickyFirstColumn"
                :clone-header-in-footer="options.cloneHeaderInFooter"
                :loading="options.loading"
                height="400px"
                @state-change="({ change }) => (lastEvent = `${change.reason} (${change.source})`)"
            >
                <template #cell-isActive="{ value }">
                    <span class="badge" :class="value ? 'on' : 'off'">{{ value ? 'Active' : 'Inactive' }}</span>
                </template>
            </BhDataTable>
            <p class="note">
                page {{ page }} · selection {{ selection.join(', ') || 'none' }} · sorting {{ sorting.map((s) => `${s.field} ${s.direction}`).join(', ') || 'none' }} · last change:
                {{ lastEvent || '—' }}
            </p>
        </section>

        <section>
            <h2>Server mode with <code>dataSource</code></h2>
            <div class="controls"><input v-model="serverSearch" type="search" placeholder="Search on the server…" /></div>
            <BhDataTable :columns="columns" :data-source="serverSource" :search="serverSearch" row-key="id" sortable />
        </section>

        <section class="themed">
            <h2>Theme with a few variables</h2>
            <BhDataTable :rows="users.slice(0, 5)" :columns="columns.slice(0, 4)" :pagination="false" />
        </section>
    </main>
</template>

<style>
body {
    margin: 0;
    font-family: system-ui, sans-serif;
    background: #f8fafc;
    color: #0e1726;
}
.page {
    max-width: 1200px;
    margin: 0 auto;
    padding: 24px 16px 64px;
}
section {
    margin-top: 32px;
    padding: 16px;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.08);
}
.controls {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-bottom: 12px;
    font-size: 14px;
}
.note {
    font-size: 13px;
    color: #4b5563;
}
.badge {
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 12px;
}
.badge.on {
    background: #dcfce7;
    color: #166534;
}
.badge.off {
    background: #fee2e2;
    color: #991b1b;
}
.themed .bh-datatable {
    --bh-primary: #0f766e;
    --bh-surface: #f0fdfa;
    --bh-border: #99f6e4;
    --bh-radius: 0.75rem;
}
</style>
