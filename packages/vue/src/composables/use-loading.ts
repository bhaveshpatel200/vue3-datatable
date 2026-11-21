import { DATA_CHANGE_REASONS } from '@bhplugin/datatable-core';
import type { DataTable } from '@bhplugin/datatable-core';
import { computed, ref, watch } from 'vue';
import type { ComputedRef } from 'vue';

export interface LoadingInput {
    /** The `loading` prop. */
    readonly loading: () => boolean;
    /** Server mode where the parent loads the rows (no `dataSource`). */
    readonly manualServer: () => boolean;
    readonly rows: () => unknown;
    /** `dataSource` is loading. */
    readonly sourceLoading: () => boolean;
}

/**
 * In server mode, the table shows the loader as soon as it asks for new rows, without waiting for
 * the parent to set `loading` (as in v3). New rows or a change of `loading` end it.
 */
export function useLoading<TRow extends object>(table: DataTable<TRow>, input: LoadingInput): ComputedRef<boolean> {
    const waiting = ref(input.loading());
    watch(input.loading, (value) => {
        waiting.value = value;
    });
    watch(input.rows, () => {
        waiting.value = input.loading();
    });
    table.on('stateChange', ({ change }) => {
        if (input.manualServer() && DATA_CHANGE_REASONS.has(change.reason)) waiting.value = true;
    });
    return computed(() => waiting.value || input.sourceLoading());
}
