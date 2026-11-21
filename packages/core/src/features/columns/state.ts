import { createLookup, isRecord, isSafeKey, own, toArray, withoutUndefined } from '../../kernel';
import type { ColumnDef, ColumnLayout, PinSide, ResolvedColumn } from './types';

const DEFAULTS = {
    title: '',
    type: 'text',
    sortable: true,
    filterable: true,
    searchable: true,
    hidden: false,
    headerClass: '',
    cellClass: '',
    resizable: true,
    reorderable: true,
} as const;

/** Applies defaults and the user's layout to one column definition. */
export function resolveColumn<TRow extends object>(def: ColumnDef<TRow>, layout: ColumnLayout): ResolvedColumn<TRow> {
    const field = def.field as string;
    const merged = { ...DEFAULTS, ...withoutUndefined(def) };
    const visible = own(layout.visibility, field);
    const savedWidth = own(layout.widths, field);
    return {
        ...merged,
        field,
        hidden: visible === undefined ? merged.hidden : !visible,
        // A width the user saved (in pixels) wins over the definition's.
        width: savedWidth === undefined ? def.width : `${String(savedWidth)}px`,
        minWidth: def.minWidth,
        maxWidth: def.maxWidth,
        format: def.format,
        pinned: own(layout.pinned, field) ?? def.pinned,
        headerAttrs: {},
        cellAttrs: {},
    };
}

/** Sorts columns by `order`. Columns not listed keep their relative order, after the listed ones. */
export function orderColumns<T extends { readonly field: string }>(columns: readonly T[], order: readonly string[]): T[] {
    if (order.length === 0) return [...columns];
    const rank = new Map(order.map((field, index) => [field, index]));
    const position = (column: T, index: number): number => rank.get(column.field) ?? order.length + index;
    return columns
        .map((column, index) => ({ column, position: position(column, index) }))
        .sort((a, b) => a.position - b.position)
        .map(({ column }) => column);
}

/** Resolves every column definition and applies the layout's order. */
export function resolveColumns<TRow extends object>(defs: readonly ColumnDef<TRow>[], layout: ColumnLayout): ResolvedColumn<TRow>[] {
    return orderColumns(
        defs.map((def) => resolveColumn(def, layout)),
        layout.order,
    );
}

const MIN_WIDTH = 20;
const MAX_WIDTH = 4000;

const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
const isWidth = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= MIN_WIDTH && value <= MAX_WIDTH;
const isPinSide = (value: unknown): value is PinSide => value === 'left' || value === 'right';

function sanitizeMap<V>(value: unknown, fields: ReadonlySet<string>, isValid: (entry: unknown) => entry is V): Record<string, V> {
    const result = createLookup<V>();
    if (!isRecord(value)) return result;
    for (const [field, entry] of Object.entries(value)) {
        if (isSafeKey(field) && fields.has(field) && isValid(entry)) result[field] = entry;
    }
    return result;
}

function sanitizeOrder(value: unknown, fields: ReadonlySet<string>): string[] {
    const order = new Set<string>();
    for (const field of toArray(value)) {
        if (typeof field === 'string' && fields.has(field)) order.add(field);
    }
    return [...order];
}

/**
 * Validates a column layout from outside (saved state, `localStorage`, props). Unknown fields, unsafe
 * keys and out-of-range values are dropped.
 */
export function sanitizeColumnLayout(input: unknown, fields: ReadonlySet<string>): ColumnLayout {
    if (!isRecord(input)) return { order: [], visibility: createLookup(), widths: createLookup(), pinned: createLookup() };
    return {
        order: sanitizeOrder(input.order, fields),
        visibility: sanitizeMap(input.visibility, fields, isBoolean),
        widths: sanitizeMap(input.widths, fields, isWidth),
        pinned: sanitizeMap(input.pinned, fields, isPinSide),
    };
}
