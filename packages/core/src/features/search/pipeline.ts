import { getValue, toText } from '../../kernel';
import type { SearchableColumn } from './types';

/**
 * Keeps the rows where any visible, searchable column contains the search text (case-insensitive).
 * Plain text comparison: the search text is never turned into a regular expression.
 */
export function applySearch<TRow extends object>(rows: readonly TRow[], columns: readonly SearchableColumn[], search: string): readonly TRow[] {
    if (search === '' || rows.length === 0) return rows;
    const query = search.toLowerCase();
    const fields = columns.filter((column) => column.searchable && !column.hidden).map((column) => column.field);
    return rows.filter((row) => fields.some((field) => toText(getValue(row, field)).toLowerCase().includes(query)));
}
