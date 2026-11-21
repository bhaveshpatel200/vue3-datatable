import { toArray } from '../../kernel';
import type { RowId } from '../../kernel';
import type { SelectAllState } from './types';

const MAX_SELECTION = 100_000;

export function getSelectAllState(pageIds: readonly RowId[], selected: readonly RowId[]): SelectAllState {
    if (pageIds.length === 0 || selected.length === 0) return false;
    const chosen = new Set(selected);
    const count = pageIds.filter((id) => chosen.has(id)).length;
    if (count === pageIds.length) return true;
    return count > 0 ? null : false;
}

export function toggleSelected(selected: readonly RowId[], id: RowId): RowId[] {
    return selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
}

/**
 * Selects or unselects every row on the page. Without `keepOthers`, the result holds only the page's
 * rows (the v3 behavior, where selection never spans pages).
 */
export function selectPage(selected: readonly RowId[], pageIds: readonly RowId[], checked: boolean, keepOthers: boolean): RowId[] {
    if (!keepOthers) return checked ? [...pageIds] : [];
    const onPage = new Set(pageIds);
    const others = selected.filter((id) => !onPage.has(id));
    return checked ? [...others, ...pageIds] : others;
}

export function sameIds(a: readonly RowId[], b: readonly RowId[]): boolean {
    return a.length === b.length && a.every((id, index) => id === b[index]);
}

const isRowId = (value: unknown): value is RowId => typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));

/** Validates a selection from outside: strings and finite numbers only, without duplicates. */
export function sanitizeSelection(input: unknown): RowId[] {
    return [...new Set(toArray(input).filter(isRowId))].slice(0, MAX_SELECTION);
}
