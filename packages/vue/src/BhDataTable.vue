<script setup lang="ts" generic="TRow extends object">
import type { ColumnFilters, DataTableOptions, ProFeature, RowId, SortDescriptor } from '@bhplugin/datatable-core';
import { computed, provide, ref } from 'vue';
import TableBody from './components/TableBody.vue';
import HeaderRow from './components/HeaderRow.vue';
import IconLoader from './components/icons/IconLoader.vue';
import PluginMount from './components/PluginMount.vue';
import TablePagination from './components/TablePagination.vue';
import { createExpose } from './composables/expose';
import { forwardEvents } from './composables/forward-events';
import type { Send } from './composables/forward-events';
import { useDataTable } from './composables/use-data-table';
import { useLoading } from './composables/use-loading';
import { bindModels, createSyncGuard, initialStateFrom } from './composables/use-table-models';
import { collectMounts, TABLE_CONTEXT } from './context';
import type { TableContext } from './context';
import { resolveMessages } from './messages';
import type { BhDataTableEmits, BhDataTableProps, CellSlotProps, HeaderSlotProps } from './types';

const PRO_PROPS = ['resizableColumns', 'reorderableColumns', 'pinnableColumns', 'columnChooser', 'excelExportButton'] as const satisfies readonly ProFeature[];

const props = withDefaults(defineProps<BhDataTableProps<TRow>>(), {
    rows: () => [],
    mode: 'client',
    totalRows: 0,
    striped: true,
    hover: true,
    pagination: true,
    pageSizeOptions: () => [10, 20, 30, 50, 100],
    showPageSize: true,
    showNumbers: true,
    pageWindowSize: 5,
    showFirstPage: true,
    showLastPage: true,
    skeletonRowCount: 10,
    height: '500px',
});
const emit = defineEmits<BhDataTableEmits<TRow>>();
const slots = defineSlots<
    {
        [name: `cell-${string}`]: ((props: CellSlotProps<TRow>) => unknown) | undefined;
        [name: `header-${string}`]: ((props: HeaderSlotProps<TRow>) => unknown) | undefined;
    } & {
        empty?: () => unknown;
        loading?: () => unknown;
        'first-arrow'?: () => unknown;
        'previous-arrow'?: () => unknown;
        'next-arrow'?: () => unknown;
        'last-arrow'?: () => unknown;
    }
>();

// The compiler only sees `defineModel` in top-level declarations.
const page = defineModel<number>('page', { default: 1 });
const pageSize = defineModel<number>('pageSize', { default: 10 });
const sorting = defineModel<readonly SortDescriptor[]>('sorting', { default: () => [] });
const search = defineModel<string>('search', { default: '' });
const columnFilters = defineModel<ColumnFilters>('columnFilters', { default: () => ({}) });
const selection = defineModel<readonly RowId[]>('selection', { default: () => [] });
const models = { page, pageSize, sorting, search, columnFilters, selection };

// Copies, so rows or columns changed in place (push, `column.hidden = true`) are picked up too.
const rows = computed(() => [...props.rows]);
const columns = computed(() => props.columns.map((column) => ({ ...column })));
const proFeatures = computed(() => PRO_PROPS.filter((name) => props[name] === true));
const initialState = initialStateFrom(models);
const options = (): DataTableOptions<TRow> => ({
    columns: columns.value,
    rows: rows.value,
    rowKey: props.rowKey,
    mode: props.mode,
    totalRows: props.totalRows,
    dataSource: props.dataSource,
    pagination: props.pagination,
    sortable: props.sortable,
    columnFilter: props.columnFilter,
    preserveSelection: props.preserveSelection,
    pageWindowSize: props.pageWindowSize,
    plugins: props.plugins,
    proFeatures: proFeatures.value,
    pluginOptions: { excelExport: props.excelExportOptions, columnStateKey: props.columnStateKey },
    initialState,
});

const view = useDataTable<TRow>(options);
const { table } = view;
const guard = createSyncGuard();
bindModels(table, models, guard);
forwardEvents(table, emit as Send<TRow>, guard);

const isLoading = useLoading(table, {
    loading: () => props.loading,
    manualServer: () => props.mode === 'server' && !props.dataSource,
    rows: () => props.rows,
    sourceLoading: () => view.loading.value,
});
const hasRows = computed(() => view.totalRows.value > 0);
const mounts = collectMounts(table);
const messages = computed(() => resolveMessages(props.messages));
const settings = computed(() => ({
    selectable: props.selectable,
    sortable: props.sortable,
    columnFilter: props.columnFilter,
    stickyHeader: props.stickyHeader,
    stickyFirstColumn: props.stickyFirstColumn,
}));
const tableClasses = computed(() => ({
    'bh-table-striped': props.striped,
    'bh-table-hover': props.hover,
    'bh-table-bordered': props.bordered,
    'bh-table-compact': props.compact,
}));

const context: TableContext<TRow> = { table, view, settings, messages, openFilter: ref<string>(), headerMounts: mounts.headerCell };
provide(TABLE_CONTEXT, context as unknown as TableContext);

const onRowClick = (row: unknown): void => {
    emit('rowClick', row as TRow);
};
const onRowDblclick = (row: unknown): void => {
    emit('rowDblclick', row as TRow);
};
const asCell = (scope: CellSlotProps<Record<string, unknown>>) => scope as unknown as CellSlotProps<TRow>;
const asHeader = (scope: { column: unknown }) => scope as HeaderSlotProps<TRow>;

defineExpose(createExpose(table));
void slots;
</script>

<template>
    <div class="bh-datatable">
        <div v-if="mounts.toolbar.length > 0" class="bh-plugin-toolbar">
            <PluginMount v-for="point in mounts.toolbar" :key="point.name" tag="div" :name="point.name" :mount="point.mount" />
        </div>
        <div class="bh-table-responsive" :class="{ 'bh-loading': isLoading }" :style="{ height: stickyHeader ? height : undefined }" :aria-busy="isLoading || undefined">
            <table :class="tableClasses">
                <thead :class="{ 'bh-sticky-header': stickyHeader }">
                    <HeaderRow>
                        <template #title="scope">
                            <slot :name="`header-${scope.column.field}`" v-bind="asHeader(scope)">{{ scope.column.title }}</slot>
                        </template>
                    </HeaderRow>
                </thead>
                <TableBody
                    :loading="isLoading"
                    :skeleton-row-count="skeletonRowCount"
                    :select-row-on-click="selectRowOnClick"
                    :row-class="rowClass as never"
                    :cell-class="cellClass as never"
                    @row-click="onRowClick"
                    @row-dblclick="onRowDblclick"
                >
                    <template #cell="scope">
                        <slot :name="`cell-${scope.column.field}`" v-bind="asCell(scope)">{{ scope.text }}</slot>
                    </template>
                    <template #empty>
                        <slot name="empty">{{ messages.noData }}</slot>
                    </template>
                </TableBody>
                <tfoot v-if="cloneHeaderInFooter" :class="{ 'bh-sticky-footer': stickyHeader }">
                    <HeaderRow footer>
                        <template #title="scope">
                            <slot :name="`header-${scope.column.field}`" v-bind="asHeader(scope)">{{ scope.column.title }}</slot>
                        </template>
                    </HeaderRow>
                </tfoot>
            </table>

            <div v-if="hasRows && isLoading" class="bh-loader-overlay" role="status" :aria-label="messages.loading">
                <slot name="loading"><IconLoader /></slot>
            </div>
        </div>
        <TablePagination
            v-if="pagination && hasRows"
            :loading="isLoading"
            :page-size-options="pageSizeOptions"
            :show-page-size="showPageSize"
            :show-numbers="showNumbers"
            :show-first-page="showFirstPage"
            :show-last-page="showLastPage"
        >
            <template v-if="$slots['first-arrow']" #first-arrow><slot name="first-arrow" /></template>
            <template v-if="$slots['previous-arrow']" #previous-arrow><slot name="previous-arrow" /></template>
            <template v-if="$slots['next-arrow']" #next-arrow><slot name="next-arrow" /></template>
            <template v-if="$slots['last-arrow']" #last-arrow><slot name="last-arrow" /></template>
        </TablePagination>
        <PluginMount v-for="point in mounts.overlay" :key="point.name" tag="div" class="bh-plugin-overlay" :name="point.name" :mount="point.mount" />
    </div>
</template>
