import { getValue, toDateKey, toNumber, toText } from '../../kernel';
import type { ColumnType } from '../../kernel';
import type { SortableColumn, SortDescriptor } from './types';

type Compare = (a: unknown, b: unknown) => number;

const collator = new Intl.Collator(undefined, { sensitivity: 'base' });

const order = (a: number | string, b: number | string): number => {
    if (a < b) return -1;
    return a > b ? 1 : 0;
};

const booleanRank = (value: unknown): number => {
    if (value === true) return 1;
    return value === false ? 0 : -1;
};

/** Empty values sort first in ascending order, as in v3. */
const COMPARATORS: Readonly<Record<ColumnType, Compare>> = {
    text: (a, b) => collator.compare(toText(a), toText(b)),
    number: (a, b) => order(toNumber(a) ?? Number.NEGATIVE_INFINITY, toNumber(b) ?? Number.NEGATIVE_INFINITY),
    date: (a, b) => order(toDateKey(a), toDateKey(b)),
    boolean: (a, b) => order(booleanRank(a), booleanRank(b)),
};

/** Sorts a copy of the rows. Later descriptors break ties of earlier ones. The input is never changed. */
export function applySorting<TRow extends object>(rows: readonly TRow[], columns: readonly SortableColumn[], sorting: readonly SortDescriptor[]): readonly TRow[] {
    const keys = sorting.flatMap((descriptor) => {
        const column = columns.find((candidate) => candidate.field === descriptor.field);
        return column ? [{ field: column.field, compare: COMPARATORS[column.type], sign: descriptor.direction === 'desc' ? -1 : 1 }] : [];
    });
    if (keys.length === 0) return rows;
    return [...rows].sort((a, b) => {
        for (const key of keys) {
            const result = key.compare(getValue(a, key.field), getValue(b, key.field)) * key.sign;
            if (result !== 0) return result;
        }
        return 0;
    });
}
