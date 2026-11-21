import type { Cleanup, DataTable, ResolvedColumn } from '@bhplugin/datatable-core';
import { inject } from 'vue';
import type { ComputedRef, InjectionKey, Ref } from 'vue';
import type { UseDataTableReturn } from './composables/use-data-table';
import type { DataTableMessages } from './messages';

/** Display settings the inner components need. */
export interface TableSettings {
    readonly selectable: boolean;
    readonly sortable: boolean;
    readonly columnFilter: boolean;
    readonly stickyHeader: boolean;
    readonly stickyFirstColumn: boolean;
}

export interface MountPoint {
    readonly name: string;
    readonly mount: (element: HTMLElement) => Cleanup;
}

export interface HeaderMountPoint<TRow extends object> {
    readonly name: string;
    readonly mount: (element: HTMLElement, column: ResolvedColumn<TRow>) => Cleanup;
}

/** What `<BhDataTable>` shares with its inner components. */
export interface TableContext<TRow extends object = Record<string, unknown>> {
    readonly table: DataTable<TRow>;
    readonly view: UseDataTableReturn<TRow>;
    readonly settings: ComputedRef<TableSettings>;
    readonly messages: ComputedRef<DataTableMessages>;
    /** Field of the column whose filter menu is open. */
    readonly openFilter: Ref<string | undefined>;
    readonly headerMounts: readonly HeaderMountPoint<TRow>[];
}

export const TABLE_CONTEXT: InjectionKey<TableContext> = Symbol('bh-data-table');

export function useTableContext(): TableContext {
    const context = inject(TABLE_CONTEXT);
    if (!context) throw new Error('[@bhplugin/vue3-datatable] This component only works inside <BhDataTable>.');
    return context;
}

/** The mount points plugins ask for. Plugins never change after the table is created. */
export function collectMounts<TRow extends object>(table: DataTable<TRow>): { toolbar: MountPoint[]; overlay: MountPoint[]; headerCell: HeaderMountPoint<TRow>[] } {
    const toolbar: MountPoint[] = [];
    const overlay: MountPoint[] = [];
    const headerCell: HeaderMountPoint<TRow>[] = [];
    for (const { name, mount } of table.getPlugins()) {
        const { toolbar: onToolbar, overlay: onOverlay, headerCell: onHeader } = mount ?? {};
        if (onToolbar) toolbar.push({ name, mount: (element) => onToolbar(element, table) });
        if (onOverlay) overlay.push({ name, mount: (element) => onOverlay(element, table) });
        if (onHeader) headerCell.push({ name, mount: (element, column) => onHeader(element, column, table) });
    }
    return { toolbar, overlay, headerCell };
}
