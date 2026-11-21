import type { DataTable } from '@bhplugin/datatable-core';
import type { BhDataTableEmits } from '../types';
import type { SyncGuard } from './use-table-models';

/** The component's `emit`, as a single generic function. */
export type Send<TRow extends object> = <K extends keyof BhDataTableEmits<TRow>>(event: K, ...args: BhDataTableEmits<TRow>[K]) => void;

/**
 * Passes the table's events on to the parent. `stateChange` always goes through, so server mode can
 * load data; the other events are skipped for changes the parent made itself through props.
 */
export function forwardEvents<TRow extends object>(table: DataTable<TRow>, send: Send<TRow>, guard: SyncGuard): void {
    const own = (run: () => void): void => {
        if (!guard.active()) run();
    };
    table.on('stateChange', (payload) => {
        send('stateChange', payload);
    });
    table.on('pageChange', ({ page }) => {
        own(() => {
            send('pageChange', page);
        });
    });
    table.on('pageSizeChange', ({ pageSize }) => {
        own(() => {
            send('pageSizeChange', pageSize);
        });
    });
    table.on('sortChange', ({ sorting }) => {
        own(() => {
            send('sortChange', sorting);
        });
    });
    table.on('filterChange', ({ columnFilters }) => {
        own(() => {
            send('filterChange', columnFilters);
        });
    });
    table.on('searchChange', ({ search }) => {
        own(() => {
            send('searchChange', search);
        });
    });
    table.on('selectionChange', ({ selection, rows }) => {
        own(() => {
            send('selectionChange', { selection, rows });
        });
    });
    table.on('columnsChange', ({ columns }) => {
        send('columnsChange', columns);
    });
    table.on('reset', () => {
        send('reset');
    });
    table.on('dataError', ({ error }) => {
        send('dataError', error);
    });
}
