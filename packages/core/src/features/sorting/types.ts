import type { ColumnType } from '../../kernel';

export type SortDirection = 'asc' | 'desc';

export interface SortDescriptor {
    readonly field: string;
    readonly direction: SortDirection;
}

/** The column details sorting needs. */
export interface SortableColumn {
    readonly field: string;
    readonly type: ColumnType;
}
