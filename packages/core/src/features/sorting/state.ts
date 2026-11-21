import { isRecord, toArray } from '../../kernel';
import type { SortableColumn, SortDescriptor, SortDirection } from './types';

/** The next sorting after a header click: ascending first, then descending (as in v3). */
export function toggleSorting(sorting: readonly SortDescriptor[], field: string): SortDescriptor[] {
    const current = sorting[0];
    const direction: SortDirection = current?.field === field && current.direction === 'asc' ? 'desc' : 'asc';
    return [{ field, direction }];
}

export function sameSorting(a: readonly SortDescriptor[], b: readonly SortDescriptor[]): boolean {
    return a.length === b.length && a.every((item, index) => item.field === b[index]?.field && item.direction === b[index].direction);
}

const isDirection = (value: unknown): value is SortDirection => value === 'asc' || value === 'desc';

/** Validates sorting from outside. Unknown fields, duplicates and invalid directions are dropped. */
export function sanitizeSorting(input: unknown, columns: readonly SortableColumn[]): SortDescriptor[] {
    const fields = new Set(columns.map((column) => column.field));
    const seen = new Set<string>();
    return toArray(input).flatMap((item) => {
        if (!isRecord(item)) return [];
        const { field, direction } = item;
        if (typeof field !== 'string' || !fields.has(field) || seen.has(field) || !isDirection(direction)) return [];
        seen.add(field);
        return [{ field, direction }];
    });
}
