<script setup lang="ts">
import type { ResolvedColumn } from '@bhplugin/datatable-core';
import { computed } from 'vue';
import { useTableContext } from '../context';
import ColumnFilter from './ColumnFilter.vue';
import PluginMount from './PluginMount.vue';
import SelectCheckbox from './SelectCheckbox.vue';
import SortIcon from './SortIcon.vue';

/** One header row. Also used for the copy in the footer, which has no filters and no plugin mounts. */
const props = defineProps<{ footer?: boolean }>();
defineSlots<{ title: (props: { column: ResolvedColumn }) => unknown }>();
const { table, view, settings, messages, headerMounts } = useTableContext();

const sorting = computed(() => view.state.value.sorting);
const firstField = computed(() => view.visibleColumns.value[0]?.field);
const isSortable = (column: ResolvedColumn): boolean => settings.value.sortable && column.sortable;
const directionOf = (column: ResolvedColumn) => sorting.value.find((sort) => sort.field === column.field)?.direction;
const ariaSort = (column: ResolvedColumn): 'ascending' | 'descending' | undefined => {
    const direction = directionOf(column);
    if (!direction) return undefined;
    return direction === 'asc' ? 'ascending' : 'descending';
};

const headerClass = (column: ResolvedColumn) => {
    const sticky = settings.value.stickyFirstColumn && column.field === firstField.value;
    return { 'bh-sortable': isSortable(column), 'bh-sticky-col': sticky, 'bh-sticky-offset': sticky && settings.value.selectable };
};
const sizeStyle = (column: ResolvedColumn) => ({ width: column.width, 'min-width': column.minWidth, 'max-width': column.maxWidth });

const sort = (column: ResolvedColumn): void => {
    if (isSortable(column)) table.toggleSort(column.field, 'user');
};
const showFilters = computed(() => settings.value.columnFilter && !props.footer);
const mounts = computed(() => (props.footer ? [] : headerMounts));
</script>

<template>
    <tr>
        <th v-if="settings.selectable" class="bh-checkbox-cell" :class="{ 'bh-sticky-top': settings.stickyHeader, 'bh-sticky-col': settings.stickyFirstColumn }">
            <SelectCheckbox :checked="view.selectAllState.value" :label="messages.selectAllRows" allow-indeterminate @change="(checked) => table.selectPage(checked, 'user')" />
        </th>
        <th
            v-for="column in view.visibleColumns.value"
            :key="column.field"
            scope="col"
            :aria-sort="ariaSort(column)"
            :class="headerClass(column)"
            :style="sizeStyle(column)"
            v-bind="column.headerAttrs"
        >
            <div
                class="bh-header-cell"
                :class="column.headerClass"
                :role="isSortable(column) ? 'button' : undefined"
                :tabindex="isSortable(column) ? 0 : undefined"
                @click="sort(column)"
                @keydown.enter.prevent="sort(column)"
                @keydown.space.prevent="sort(column)"
            >
                <slot name="title" :column="column" />
                <SortIcon v-if="isSortable(column)" :direction="directionOf(column)" />
            </div>
            <ColumnFilter v-if="showFilters && column.filterable" :column="column" />
            <PluginMount v-for="point in mounts" :key="point.name" tag="span" class="bh-plugin-header" :name="point.name" :mount="(element) => point.mount(element, column)" />
        </th>
    </tr>
</template>
