import { isEmptyValue, toDateKey, toNumber, toText } from '../../kernel';
import type { ColumnType } from '../../kernel';
import type { ColumnFilter, FilterCondition, FilterValue } from './types';

type Predicate = (cell: unknown, filter: FilterValue) => boolean;
type PredicateTable = Partial<Readonly<Record<FilterCondition, Predicate>>>;

const lower = (value: unknown): string => toText(value).toLowerCase();

const TEXT: PredicateTable = {
    contains: (cell, filter) => lower(cell).includes(lower(filter)),
    notContains: (cell, filter) => !lower(cell).includes(lower(filter)),
    equals: (cell, filter) => lower(cell) === lower(filter),
    notEquals: (cell, filter) => lower(cell) !== lower(filter),
    startsWith: (cell, filter) => lower(cell).startsWith(lower(filter)),
    endsWith: (cell, filter) => lower(cell).endsWith(lower(filter)),
};

const numbers =
    (test: (cell: number, filter: number) => boolean): Predicate =>
    (cell, filter) => {
        const a = toNumber(cell);
        const b = toNumber(filter);
        return a !== undefined && b !== undefined && test(a, b);
    };

const NUMBER: PredicateTable = {
    equals: numbers((a, b) => a === b),
    notEquals: numbers((a, b) => a !== b),
    greaterThan: numbers((a, b) => a > b),
    greaterThanOrEqual: numbers((a, b) => a >= b),
    lessThan: numbers((a, b) => a < b),
    lessThanOrEqual: numbers((a, b) => a <= b),
};

const dates =
    (test: (cell: string, filter: string) => boolean): Predicate =>
    (cell, filter) => {
        const a = toDateKey(cell);
        const b = toDateKey(filter);
        return a !== '' && b !== '' && test(a, b);
    };

const DATE: PredicateTable = {
    equals: dates((a, b) => a === b),
    notEquals: dates((a, b) => a !== b),
    greaterThan: dates((a, b) => a > b),
    lessThan: dates((a, b) => a < b),
};

const BOOLEAN: PredicateTable = {
    equals: (cell, filter) => cell === filter,
};

const BY_TYPE: Readonly<Record<ColumnType, PredicateTable>> = { text: TEXT, number: NUMBER, date: DATE, boolean: BOOLEAN };

/** The conditions each column type offers, in menu order. The same lists as v3. */
const CONDITIONS: Readonly<Record<ColumnType, readonly FilterCondition[]>> = {
    text: ['none', 'contains', 'notContains', 'equals', 'notEquals', 'startsWith', 'endsWith', 'isEmpty', 'isNotEmpty'],
    number: ['none', 'equals', 'notEquals', 'greaterThan', 'greaterThanOrEqual', 'lessThan', 'lessThanOrEqual', 'isEmpty', 'isNotEmpty'],
    date: ['none', 'equals', 'notEquals', 'greaterThan', 'lessThan', 'isEmpty', 'isNotEmpty'],
    boolean: ['none', 'equals'],
};

export function conditionsFor(type: ColumnType): readonly FilterCondition[] {
    return CONDITIONS[type];
}

/** The condition a column starts with, and the one picked when the user types into an unfiltered column. */
export function defaultCondition(type: ColumnType): FilterCondition {
    return type === 'text' ? 'contains' : 'equals';
}

const hasValue = (value: FilterValue | undefined): value is FilterValue => value !== undefined && value !== '';

/** True when the filter removes rows. Number and date filters with an unreadable value are ignored. */
export function isFilterActive(filter: ColumnFilter, type: ColumnType): boolean {
    if (filter.condition === 'isEmpty' || filter.condition === 'isNotEmpty') return true;
    if (filter.condition === 'none' || !hasValue(filter.value)) return false;
    if (type === 'number') return toNumber(filter.value) !== undefined;
    if (type === 'date') return toDateKey(filter.value) !== '';
    return true;
}

/** True when the cell passes the filter. */
export function matchesFilter(cell: unknown, filter: ColumnFilter, type: ColumnType): boolean {
    if (filter.condition === 'isEmpty') return isEmptyValue(cell);
    if (filter.condition === 'isNotEmpty') return !isEmptyValue(cell);
    const predicate = BY_TYPE[type][filter.condition];
    if (!predicate || !hasValue(filter.value)) return true;
    return predicate(cell, filter.value);
}
