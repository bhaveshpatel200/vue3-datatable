# Migrating from v3 to v4

Version 4 is a rewrite with a new developer API. **What your users see doesn't change:** the same look, the same markup structure, the same texts and the same behavior. Only your code changes. Most apps need 10–20 minutes.

v3 keeps getting security and critical fixes for 12 months after v4 is released (`npm install @bhplugin/vue3-datatable@3`).

**Checking your migration:** take screenshots of your tables before upgrading and compare them after. They should match.

## 1. Install and import

v4 needs Vue 3.5 or newer.

```ts
// v3
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';

// v4
import { BhDataTable } from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/style.css';
```

```vue
<!-- v3 -->
<vue3-datatable :rows="rows" :columns="cols" />

<!-- v4 -->
<BhDataTable :rows="rows" :columns="cols" />
```

Using Nuxt? Add `'@bhplugin/vue3-datatable/nuxt'` to `modules` and drop the import.

## 2. Types

Type names lose the `I` prefix. There are no aliases for the old names.

| v3 | v4 |
|---|---|
| `IColumnDefinition` | `ColumnDef<TRow>` |
| `IColumnType` | `ColumnType` |
| `IFilterCondition` | `FilterCondition` |
| `IDataTableProps` | `BhDataTableProps<TRow>` |
| `IServerChangeResponse` | `{ state: DataTableState; change: StateChange }` |
| `ISortChangeResponse` | `SortDescriptor[]` |

`ColumnDef<User>` checks `field` against your row type, including dot paths such as `'address.city'`.

## 3. Columns

The shape stays `{ field, title, type, … }`. Renamed options:

| v3 | v4 |
|---|---|
| `sort: false` | `sortable: false` |
| `filter: false` | `filterable: false` |
| `search: false` | `searchable: false` |
| `hide: true` | `hidden: true` |
| `type: 'string'` | `type: 'text'` (the default, so you can leave it out) |
| `type: 'bool'` | `type: 'boolean'` |
| `isUnique: true` | `row-key="id"` on the table |
| `value` / `condition` (starting filter) | the table's `column-filters` prop (see [Filters](#7-filters)) |
| `cellRenderer` | a `cell-{field}` slot, or `format` for plain text (see [Custom cells](#5-custom-cells)) |
| `html` | removed |

```ts
// v3
const cols = [
    { field: 'id', title: 'ID', type: 'number', isUnique: true },
    { field: 'name', title: 'Name', type: 'string' },
    { field: 'isActive', title: 'Active', type: 'bool', filter: false },
    { field: 'notes', title: 'Notes', hide: true, sort: false },
];

// v4
const cols: ColumnDef<User>[] = [
    { field: 'id', title: 'ID', type: 'number' },
    { field: 'name', title: 'Name' },
    { field: 'isActive', title: 'Active', type: 'boolean', filterable: false },
    { field: 'notes', title: 'Notes', hidden: true, sortable: false },
];
// <BhDataTable :columns="cols" row-key="id" … />
```

Unchanged: `field`, `title`, `width`, `minWidth`, `maxWidth`, `headerClass`, `cellClass`.

## 4. Table props

| v3 | v4 |
|---|---|
| `skin="bh-table-striped bh-table-hover"` | `striped` and `hover` (both on by default), `bordered`, `compact` |
| `hasCheckbox` | `selectable` |
| `isServerMode` | `mode="server"` |
| `showNumbersCount` | `page-window-size` |
| `sortColumn` + `sortDirection` | `:sorting="[{ field, direction }]"` or `v-model:sorting` |
| `paginationInfo` | `messages.paginationInfo` |
| `noDataContent` | `messages.noData` |
| `columnFilterLang` | `messages.conditions`, `messages.filterAll`, `filterTrue`, `filterFalse` |

```vue
<!-- v3 -->
<vue3-datatable
    :rows="rows"
    :columns="cols"
    skin="bh-table-striped bh-table-bordered"
    :hasCheckbox="true"
    sortColumn="name"
    sortDirection="desc"
    :showNumbersCount="3"
    noDataContent="Nothing found"
/>

<!-- v4 -->
<BhDataTable
    :rows="rows"
    :columns="cols"
    :hover="false"
    bordered
    selectable
    :sorting="[{ field: 'name', direction: 'desc' }]"
    :page-window-size="3"
    :messages="{ noData: 'Nothing found' }"
/>
```

Unchanged: `rows`, `columns`, `loading`, `totalRows`, `search`, `page`, `pageSize`, `pageSizeOptions`, `showPageSize`, `pagination`, `showNumbers`, `showFirstPage`, `showLastPage`, `sortable`, `columnFilter`, `stickyHeader`, `height`, `stickyFirstColumn`, `cloneHeaderInFooter`, `selectRowOnClick`, `rowClass`, `cellClass`, `skeletonRowCount`.

`page`, `pageSize` and `search` now also work with `v-model` (`v-model:page`, `v-model:page-size`, `v-model:search`).

### Filter texts

`columnFilterLang` keys map to `messages` like this:

| v3 key | v4 |
|---|---|
| `no_filter` | `conditions.none` |
| `contain`, `not_contain` | `conditions.contains`, `conditions.notContains` |
| `equal`, `not_equal` | `conditions.equals`, `conditions.notEquals` |
| `start_with`, `end_with` | `conditions.startsWith`, `conditions.endsWith` |
| `greater_than`, `greater_than_equal` | `conditions.greaterThan`, `conditions.greaterThanOrEqual` |
| `less_than`, `less_than_equal` | `conditions.lessThan`, `conditions.lessThanOrEqual` |
| `is_null`, `is_not_null` | `conditions.isEmpty`, `conditions.isNotEmpty` |
| `all`, `true`, `false` | `filterAll`, `filterTrue`, `filterFalse` |

```vue
<!-- v3 -->
<vue3-datatable :columnFilterLang="{ contain: 'Contient', all: 'Tous' }" paginationInfo="{0}-{1} sur {2}" />

<!-- v4 -->
<BhDataTable :messages="{ conditions: { contains: 'Contient' }, filterAll: 'Tous', paginationInfo: '{0}-{1} sur {2}' }" />
```

## 5. Custom cells

v3 rendered `cellRenderer` HTML strings with `v-html`. v4 has no HTML-string rendering at all, so row data can never inject markup. Use a slot instead.

**The slot name changes, and so does `value`:** in v3, `value` was the whole row; in v4 it's the cell value, and the row is `row`.

```vue
<!-- v3 -->
<vue3-datatable :rows="rows" :columns="cols">
    <template #name="data">
        <strong>{{ data.value.name }}</strong> ({{ data.value.email }})
    </template>
</vue3-datatable>

<!-- v4 -->
<BhDataTable :rows="rows" :columns="cols">
    <template #cell-name="{ row, value }">
        <strong>{{ value }}</strong> ({{ row.email }})
    </template>
</BhDataTable>
```

```ts
// v3
{ field: 'status', cellRenderer: (row) => `<span class="badge">${row.status}</span>` }

// v4: markup goes in a slot
// <template #cell-status="{ value }"><span class="badge">{{ value }}</span></template>
// …or, for plain text, a format function:
{ field: 'price', type: 'number', format: (value) => `$${Number(value).toFixed(2)}` }
```

For a nested field use a dynamic slot name: ``<template #[`cell-address.city`]="{ value }">``.

Other slots:

| v3 | v4 |
|---|---|
| `#noData` | `#empty` |
| `#firstArrow`, `#previousArrow`, `#nextArrow`, `#lastArrow` | `#first-arrow`, `#previous-arrow`, `#next-arrow`, `#last-arrow` |
| — | `#header-{field}`, `#loading` (new) |

## 6. Events

| v3 | v4 | Payload change |
|---|---|---|
| `@changeServer` | `@state-change` | `{ state, change }`, see below |
| `@sortChange` | `@sort-change` | `[{ field, direction }]` instead of `{ offset, limit, field, direction }` |
| `@filterChange` | `@filter-change` | a map `{ [field]: { condition, value } }` instead of the column array |
| `@rowSelect` | `@selection-change` | `{ selection: ids, rows }` instead of the rows |
| `@rowDBClick` | `@row-dblclick` | |
| `@pageChange`, `@pageSizeChange`, `@searchChange`, `@rowClick`, `@reset` | `@page-change`, `@page-size-change`, `@search-change`, `@row-click`, `@reset` | none |

Two behavior notes:
- `@selection-change` also fires when the header "select all" checkbox is used. v3's `@rowSelect` didn't.
- Events other than `@state-change` no longer fire for values you set through props. In v3, changing the `search` prop fired `@searchChange`; in v4, watch your own variable instead.

## 7. Filters

Starting filters move from the columns to the table:

```ts
// v3
const cols = [{ field: 'city', title: 'City', value: 'Paris', condition: 'equal' }];
```

```vue
<!-- v4 -->
<BhDataTable :columns="cols" column-filter :column-filters="{ city: { condition: 'equals', value: 'Paris' } }" />
```

Condition names:

| v3 | v4 |
|---|---|
| `''` | `'none'` |
| `contain`, `not_contain` | `contains`, `notContains` |
| `equal`, `not_equal` | `equals`, `notEquals` |
| `start_with`, `end_with` | `startsWith`, `endsWith` |
| `greater_than`, `greater_than_equal` | `greaterThan`, `greaterThanOrEqual` |
| `less_than`, `less_than_equal` | `lessThan`, `lessThanOrEqual` |
| `is_null`, `is_not_null` | `isEmpty`, `isNotEmpty` |

## 8. Server mode

```vue
<!-- v3 -->
<vue3-datatable :isServerMode="true" :rows="rows" :totalRows="total" :loading="loading" :columns="cols" @changeServer="load" />

<!-- v4 -->
<BhDataTable mode="server" :rows="rows" :total-rows="total" :loading="loading" :columns="cols" @state-change="load" />
```

```ts
// v3
function load(data: IServerChangeResponse) {
    fetchUsers({ page: data.current_page, size: data.pagesize, sort: data.sort_column, dir: data.sort_direction, search: data.search });
}

// v4
import { DATA_CHANGE_REASONS } from '@bhplugin/vue3-datatable';

function load({ state, change }: { state: DataTableState; change: StateChange }) {
    if (!DATA_CHANGE_REASONS.has(change.reason)) return; // selection and column changes need no new rows
    const sort = state.sorting[0];
    fetchUsers({ page: state.pagination.page, size: state.pagination.pageSize, sort: sort?.field, dir: sort?.direction, search: state.search });
}
```

| v3 payload | v4 |
|---|---|
| `current_page` | `state.pagination.page` |
| `pagesize` | `state.pagination.pageSize` |
| `offset` | `(page - 1) * pageSize` |
| `sort_column`, `sort_direction` | `state.sorting[0]?.field`, `state.sorting[0]?.direction` |
| `search` | `state.search` |
| `column_filters` | `state.columnFilters` |
| `change_type` | `change.reason`: `'page'`, `'pageSize'`, `'sort'`, `'filter'`, `'search'`, `'reset'` |

`@state-change` fires in client mode too, and for selection and column changes; the `DATA_CHANGE_REASONS` check skips those.

**Simpler option:** a `data-source` function replaces the event, the loading flag and the total. The table calls it, cancels outdated requests and shows the loader:

```vue
<BhDataTable :columns="cols" :data-source="(query, { signal }) => fetch(`/api/users?offset=${query.offset}&limit=${query.pageSize}`, { signal }).then((r) => r.json())" />
```

## 9. Methods

| v3 | v4 |
|---|---|
| `reset()`, `getSelectedRows()`, `getFilteredRows()` | same |
| `getVisibleRows()` | `getPageRows()` |
| `getColumnFilters()` | same name; returns the filter map instead of the column array |
| `clearSelectedRows()` | `clearSelection()` |
| `selectRow(index)` | `toggleRow(row)` or `setSelection(ids)` |
| `unselectRow(index)` | `toggleRow(row)` or `setSelection(ids)` |
| `isRowSelected(index)` | `isSelected(row)` |

v3's methods took the row's position on the current page. v4's take the row itself or its id.

New: `exportCsv()`, `toCsv()`, `selectPage()`, `refresh()`, `getColumnState()`, `setColumnState()`, `resetColumns()`.

## 10. CSS

The class names your CSS may target stay the same (`bh-datatable`, `bh-table-responsive`, `bh-pagination`, `bh-page-item`, `bh-filter-menu`, `bh-checkbox`, the skins, …), with these exceptions:

| v3 class | v4 class |
|---|---|
| `active` | `bh-active` |
| `disabled` | `bh-disabled` |
| `check` | `bh-check` |
| `intermediate` | `bh-indeterminate` |
| `first-page`, `previous-page`, `next-page`, `last-page` | `bh-first-page`, `bh-previous-page`, `bh-next-page`, `bh-last-page` |

v3's markup also carried Tailwind helper classes (`bh-flex`, `bh-sticky`, `bh-left-0`, `bh-text-primary`, …). v4 removes them and styles named classes instead (`bh-header-cell`, `bh-sticky-col`, `bh-pagination-inner`, …). If your CSS targeted a helper class, target the named class instead.

The stylesheet is plain CSS now, built on variables. To restyle, set variables rather than overriding rules:

```css
.bh-datatable {
    --bh-primary: #0f766e;
}
```

## 11. Small behavior fixes

You probably won't notice these, but they are changes:

- Negative numbers sort numerically (`-5` before `3`). v3 sorted them as text.
- Clicking a link inside a row now follows it. v3 cancelled clicks on rows.
- `sticky-first-column` sticks the first *visible* column. v3 used the first defined column, even when it was hidden.
- In server mode, the loader also ends when new rows arrive, not only when `loading` changes.
- The filter menu is only in the page while it's open.
- Without `row-key`, rows are identified by their position in `rows`, as in v3.
