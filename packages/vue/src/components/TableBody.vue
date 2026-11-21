<script setup lang="ts">
import type { ResolvedColumn } from '@bhplugin/datatable-core';
import { computed } from 'vue';
import { useTableContext } from '../context';
import type { CellSlotProps } from '../types';
import { classFor } from '../utils/classes';
import type { RowClass } from '../utils/classes';
import SelectCheckbox from './SelectCheckbox.vue';

type Row = Record<string, unknown>;

const props = defineProps<{ loading: boolean; skeletonRowCount: number; selectRowOnClick: boolean; rowClass: RowClass<Row>; cellClass: RowClass<Row> }>();
const emit = defineEmits<{ rowClick: [row: Row]; rowDblclick: [row: Row] }>();
defineSlots<{ cell: (props: CellSlotProps<Row>) => unknown; empty: () => unknown }>();
const { table, view, settings, messages } = useTableContext();

const hasRows = computed(() => view.totalRows.value > 0);
const columnCount = computed(() => view.visibleColumns.value.length + (settings.value.selectable ? 1 : 0));
const firstField = computed(() => view.visibleColumns.value[0]?.field);

const cellClasses = (row: Row, column: ResolvedColumn) => {
    const sticky = settings.value.stickyFirstColumn && column.field === firstField.value;
    return [classFor(props.cellClass, row), { 'bh-sticky-col': sticky, 'bh-sticky-offset': sticky && settings.value.selectable }, column.cellClass];
};
const cellProps = (row: Row, column: ResolvedColumn, index: number): CellSlotProps<Row> => {
    const value = table.getCellValue(row, column.field);
    return { row, value, text: column.format ? column.format(value, row) : value, column, index };
};
const isSelected = (row: Row): boolean => {
    void view.state.value;
    return table.isSelected(row);
};
const onRowClick = (row: Row): void => {
    if (props.selectRowOnClick && settings.value.selectable) table.toggleRow(row, 'user');
    emit('rowClick', row);
};
</script>

<template>
    <tbody>
        <template v-if="hasRows">
            <tr
                v-for="(row, index) in view.rows.value"
                :key="table.getRowId(row)"
                :class="[classFor(rowClass, row), { 'bh-clickable': selectRowOnClick }]"
                @click="onRowClick(row)"
                @dblclick="emit('rowDblclick', row)"
            >
                <td v-if="settings.selectable" :class="{ 'bh-sticky-col': settings.stickyFirstColumn }">
                    <SelectCheckbox :checked="isSelected(row)" :label="messages.selectRow" @change="table.toggleRow(row, 'user')" />
                </td>
                <td v-for="column in view.visibleColumns.value" :key="column.field" :class="cellClasses(row, column)" v-bind="column.cellAttrs">
                    <slot name="cell" v-bind="cellProps(row, column, index)" />
                </td>
            </tr>
        </template>
        <tr v-if="!hasRows && !loading">
            <td :colspan="columnCount">
                <slot name="empty">{{ messages.noData }}</slot>
            </td>
        </tr>
        <template v-if="!hasRows && loading">
            <tr v-for="i in skeletonRowCount" :key="i" class="bh-skeleton-row">
                <td v-for="j in columnCount" :key="j">
                    <div class="bh-skeleton-box"></div>
                </td>
            </tr>
        </template>
    </tbody>
</template>
