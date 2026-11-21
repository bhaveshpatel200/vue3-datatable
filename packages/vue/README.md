# @bhplugin/vue3-datatable

A Vue 3 data table with sorting, column filters, search, pagination, row selection and CSV export. **Zero dependencies**, typed rows, server mode, dark mode and a headless composable.

> Version 4 is a rewrite with a new developer API. Coming from v3? Read the [migration guide](https://github.com/bhaveshpatel200/vue3-datatable/blob/main/docs/migration-v3-to-v4.md). The table looks exactly the same.

## Install

```bash
npm install @bhplugin/vue3-datatable
```

Needs Vue 3.5 or newer.

## Quick start

```vue
<script setup lang="ts">
import { BhDataTable } from '@bhplugin/vue3-datatable';
import type { ColumnDef } from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/style.css';

interface User {
    id: number;
    name: string;
    age: number;
    address: { city: string };
}

const rows: User[] = [
    { id: 1, name: 'Caroline Jensen', age: 39, address: { city: 'Paris' } },
    { id: 2, name: 'Celeste Grant', age: 32, address: { city: 'London' } },
];

const columns: ColumnDef<User>[] = [
    { field: 'id', title: 'ID', type: 'number' },
    { field: 'name', title: 'Name' },
    { field: 'age', title: 'Age', type: 'number' },
    { field: 'address.city', title: 'City' },
];
</script>

<template>
    <BhDataTable :rows="rows" :columns="columns" row-key="id" sortable column-filter />
</template>
```

That's the whole setup. Every other option has a default.

## Columns

| Field | Type | Default | |
|---|---|---|---|
| `field` | string | required | Path to the value. Dot paths reach nested values: `'address.city'`. Typed against your row type. |
| `title` | string | | Header text. |
| `type` | `'text' \| 'number' \| 'date' \| 'boolean'` | `'text'` | Decides how the column filters and sorts. |
| `sortable` | boolean | `true` | Needs the table's `sortable` prop. |
| `filterable` | boolean | `true` | Needs the table's `column-filter` prop. |
| `searchable` | boolean | `true` | Included in the `search` text. |
| `hidden` | boolean | `false` | |
| `width`, `minWidth`, `maxWidth` | string | | CSS sizes, for example `'120px'`. |
| `headerClass`, `cellClass` | string | | Classes for the header content and each body cell. |
| `format` | `(value, row) => string` | | Display text. Always shown as text, never as HTML. |

## Props

| Prop | Type | Default | |
|---|---|---|---|
| `columns` | `ColumnDef[]` | required | |
| `rows` | `TRow[]` | `[]` | Changes made in place (`push`, `splice`) are picked up. |
| `row-key` | string or `(row) => id` | | Field (dot paths allowed) or function giving each row a unique id. Without it, rows are identified by position. |
| `mode` | `'client' \| 'server'` | `'client'` | In server mode the table doesn't filter, sort or page. |
| `total-rows` | number | `0` | Rows across all pages, in server mode. |
| `data-source` | function | | Loads pages from a server. See [Server mode](#server-mode). |
| `loading` | boolean | `false` | Skeleton rows when empty, a loader over rows otherwise. |
| `striped`, `hover` | boolean | `true` | |
| `bordered`, `compact` | boolean | `false` | |
| `selectable` | boolean | `false` | Checkbox column. |
| `select-row-on-click` | boolean | `false` | Clicking a row toggles its checkbox. |
| `preserve-selection` | boolean | `false` | Keep the selection when the page, sorting, filters or search change. |
| `sortable` | boolean | `false` | |
| `column-filter` | boolean | `false` | A filter under each column title. |
| `pagination` | boolean | `true` | |
| `page-size-options` | number[] | `[10, 20, 30, 50, 100]` | |
| `show-page-size`, `show-numbers`, `show-first-page`, `show-last-page` | boolean | `true` | |
| `page-window-size` | number | `5` | Page-number buttons shown at most. |
| `skeleton-row-count` | number | `10` | |
| `sticky-header` | boolean | `false` | |
| `height` | string | `'500px'` | Table height when `sticky-header` is on. |
| `sticky-first-column` | boolean | `false` | |
| `clone-header-in-footer` | boolean | `false` | Repeats the header row below the table. |
| `row-class`, `cell-class` | class or `(row) => class` | | |
| `messages` | object | English | Every text, for translation. See [Texts](#texts). |
| `plugins` | `DataTablePlugin[]` | | Plugins for this table only. Experimental. |

## Two-way binding

Every piece of state can be bound with `v-model`, or passed one-way as a starting value:

```vue
<BhDataTable
    v-model:page="page"
    v-model:page-size="pageSize"
    v-model:sorting="sorting"
    v-model:search="search"
    v-model:column-filters="filters"
    v-model:selection="selectedIds"
    :rows="rows"
    :columns="columns"
    row-key="id"
/>
```

`sorting` is a list of `{ field, direction }`, `column-filters` maps fields to `{ condition, value }`, and `selection` is a list of row ids. Values from outside are validated: an unknown column, an out-of-range page or a bad condition is dropped or corrected, and the corrected value is sent back.

## Events

| Event | Payload | When |
|---|---|---|
| `state-change` | `{ state, change: { reason, source } }` | After any change. Use it to load data in server mode. |
| `page-change` | page | |
| `page-size-change` | page size | |
| `sort-change` | sorting | Sorting keeps the current page. |
| `filter-change` | column filters | Goes back to page 1. |
| `search-change` | search text | Goes back to page 1. |
| `selection-change` | `{ selection, rows }` | |
| `columns-change` | column layout | Order, visibility, widths or pinning changed. |
| `row-click`, `row-dblclick` | row | |
| `reset` | | `reset()` was called. |
| `data-error` | error | `data-source` failed. |

The events other than `state-change` fire for changes made by the user or by calling a method. A value you set through a prop isn't echoed back as an event.

## Slots

| Slot | Props | |
|---|---|---|
| `cell-{field}` | `{ row, value, text, column, index }` | Custom cell content. For a dot path use a dynamic name: `` #[`cell-address.city`] ``. |
| `header-{field}` | `{ column }` | Custom header content. |
| `empty` | | Shown when there are no rows. |
| `loading` | | Replaces the loader shown over existing rows. |
| `first-arrow`, `previous-arrow`, `next-arrow`, `last-arrow` | | Pagination icons. |

```vue
<BhDataTable :rows="rows" :columns="columns">
    <template #cell-name="{ row, value }">
        <a :href="`/users/${row.id}`">{{ value }}</a>
    </template>
</BhDataTable>
```

Slot content is escaped by Vue. The table has no HTML-string rendering, so row data can never inject markup.

## Methods

Reach them through a template ref, typed with `BhDataTableExpose`:

```ts
import type { BhDataTableExpose } from '@bhplugin/vue3-datatable';

const table = useTemplateRef<BhDataTableExpose<User>>('table');
table.value?.exportCsv({ filename: 'users' });
```

| Method | |
|---|---|
| `reset()` | Restores the starting page, sorting, filters, search and selection. |
| `refresh()` | Loads the current page again from `data-source`. |
| `getSelectedRows()`, `getFilteredRows()`, `getPageRows()` | |
| `getColumnFilters()` | |
| `setSelection(ids)`, `clearSelection()`, `toggleRow(row)`, `isSelected(row)`, `selectPage(checked?)` | |
| `toCsv(options?)` | The filtered and sorted rows (or only the selected ones) as CSV text. |
| `exportCsv(options?)` | Downloads them as a `.csv` file Excel opens correctly. Cells that look like formulas are escaped. |
| `getColumnState()`, `setColumnState(layout)`, `resetColumns()` | Save and restore column order, visibility and widths. |
| `table` | The underlying table, with every action. |

CSV options: `filename`, `onlySelected`, `delimiter`, `includeHeader`.

## Server mode

The simplest way is a `data-source` function. The table calls it whenever the page, sorting, filters or search change, cancels outdated requests and shows the loading state:

```vue
<script setup lang="ts">
import type { DataSource } from '@bhplugin/vue3-datatable';

const loadUsers: DataSource<User> = async (query, { signal }) => {
    const params = new URLSearchParams({ offset: String(query.offset), limit: String(query.pageSize), search: query.search });
    const response = await fetch(`/api/users?${params}`, { signal });
    return response.json(); // { rows: User[], total: number }
};
</script>

<template>
    <BhDataTable :columns="columns" :data-source="loadUsers" row-key="id" sortable />
</template>
```

`query` holds `page`, `pageSize`, `offset`, `sorting`, `columnFilters` and `search`. Treat them as untrusted on the server: allow only known sort fields and use parameterized queries.

You can also load data yourself with `mode="server"`: listen to `state-change`, fetch, and pass `rows`, `total-rows` and `loading`.

```vue
<BhDataTable mode="server" :rows="rows" :total-rows="total" :loading="loading" :columns="columns" @state-change="load" />
```

```ts
import { DATA_CHANGE_REASONS } from '@bhplugin/vue3-datatable';
import type { DataTableState, StateChange } from '@bhplugin/vue3-datatable';

async function load({ state, change }: { state: DataTableState; change: StateChange }) {
    if (!DATA_CHANGE_REASONS.has(change.reason)) return; // selection and column changes need no new rows
    loading.value = true;
    // fetch page state.pagination.page with state.sorting, state.columnFilters, state.search …
}
```

## Styling and themes

The defaults match v3. Restyle the whole table with a few CSS variables, globally or on one table:

```css
.bh-datatable {
    --bh-primary: #0f766e;
    --bh-surface: #f0fdfa;
    --bh-border: #99f6e4;
    --bh-radius: 0.75rem;
}
```

Theme variables: `--bh-primary`, `--bh-on-primary`, `--bh-text`, `--bh-text-muted`, `--bh-bg`, `--bh-surface`, `--bh-border`, `--bh-hover`, `--bh-active`, `--bh-shadow-color`, `--bh-radius`, `--bh-spacing`, `--bh-font-size`, `--bh-line-height` and `--bh-font-family`. About 60 more variables (`--bh-header-bg`, `--bh-page-button-size`, …) give fine control; see the top of `style.css`.

Dark mode: add `class="bh-theme-dark"`, or `bh-theme-auto` to follow the system setting. `bh-inherit-font` makes the buttons and inputs use the table's font.

Every class starts with `bh-`, so the table never clashes with your own CSS.

## Texts

Pass only what you want to change:

```vue
<BhDataTable
    :messages="{
        paginationInfo: 'Showing {0} to {1} of {2} entries',
        noData: 'No data available',
        conditions: { contains: 'Contains' },
    }"
/>
```

Keys: `paginationInfo`, `noData`, `filterAll`, `filterTrue`, `filterFalse`, `conditions` (one per filter condition), and screen-reader labels `selectAllRows`, `selectRow`, `filterColumn`, `filterConditions`, `pagination`, `firstPage`, `previousPage`, `nextPage`, `lastPage`, `page`, `pageSize`, `loading`.

## Headless use

`useDataTable()` gives you the same logic without any markup:

```ts
import { useDataTable } from '@bhplugin/vue3-datatable';

const { table, rows, pagination, visibleColumns } = useDataTable<User>(() => ({ rows: users.value, columns, rowKey: 'id', sortable: true }));
// rows.value: the current page; table.setPage(2), table.toggleSort('name'), …
```

## Nuxt

```ts
// nuxt.config.ts
export default defineNuxtConfig({
    modules: ['@bhplugin/vue3-datatable/nuxt'],
});
```

This registers `<BhDataTable>` and `useDataTable()` for auto-import and adds the stylesheet.

## Accessibility

Native table markup with `scope` and `aria-sort`, labelled checkboxes with a real indeterminate state, keyboard sorting (Enter or Space on a header), filter menus that work with the arrow keys and close with Escape, and pagination buttons with labels and `aria-current`. Every label can be translated with `messages`.

## Pro

[`@bhplugin/datatable-pro`](https://vue3-datatable-document.vercel.app/pro) adds Excel export and column tools (resize, drag to reorder, pin left or right, show and hide) to this same component. Install it and call `registerPro({ licenseKey })` once.

## License

MIT
