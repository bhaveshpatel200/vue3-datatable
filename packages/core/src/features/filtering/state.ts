import { createLookup, isRecord, isSafeKey, own } from '../../kernel';
import type { ColumnType } from '../../kernel';
import { conditionsFor, defaultCondition } from './conditions';
import type { ColumnFilter, ColumnFilters, FilterableColumn, FilterCondition, FilterPatch, FilterValue } from './types';

const MAX_TEXT_LENGTH = 1000;

/** The column's current filter, or its default when the user hasn't touched it. */
export function getFilter(filters: ColumnFilters, field: string, type: ColumnType): ColumnFilter {
    return own(filters, field) ?? { condition: defaultCondition(type) };
}

function nextFilter(current: ColumnFilter, patch: FilterPatch, type: ColumnType): ColumnFilter {
    const value = 'value' in patch ? patch.value : current.value;
    let condition = patch.condition ?? current.condition;
    // Typing into a column whose condition is "none" switches to the default condition (as in v3).
    if (patch.condition === undefined && condition === 'none' && value !== undefined && value !== '') {
        condition = defaultCondition(type);
    }
    // Choosing "none" clears the value.
    if (condition === 'none' || value === undefined) return { condition };
    return { condition, value };
}

/** Applies a change to one column filter. Returns the same object when nothing changed. */
export function updateFilter(filters: ColumnFilters, column: Pick<FilterableColumn, 'field' | 'type'>, patch: FilterPatch): ColumnFilters {
    if (!isSafeKey(column.field)) return filters;
    const current = getFilter(filters, column.field, column.type);
    const next = nextFilter(current, patch, column.type);
    const unchanged = Object.hasOwn(filters, column.field) && next.condition === current.condition && next.value === current.value;
    return unchanged ? filters : { ...filters, [column.field]: next };
}

const isFilterValue = (value: unknown): value is FilterValue =>
    typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) || (typeof value === 'string' && value.length <= MAX_TEXT_LENGTH);

function sanitizeFilter(raw: unknown, type: ColumnType): ColumnFilter | undefined {
    if (!isRecord(raw)) return undefined;
    const { condition, value } = raw;
    if (typeof condition !== 'string' || !conditionsFor(type).includes(condition as FilterCondition)) return undefined;
    if (value === undefined) return { condition: condition as FilterCondition };
    return isFilterValue(value) ? { condition: condition as FilterCondition, value } : undefined;
}

/** Validates column filters from outside. Unknown fields, conditions the column type doesn't offer and invalid values are dropped. */
export function sanitizeFilters(input: unknown, columns: readonly FilterableColumn[]): ColumnFilters {
    const result = createLookup<ColumnFilter>();
    if (!isRecord(input)) return result;
    for (const column of columns) {
        const filter = isSafeKey(column.field) ? sanitizeFilter(own(input, column.field), column.type) : undefined;
        if (filter) result[column.field] = filter;
    }
    return result;
}
