/** Identifies a row: the value of the table's `rowKey`, or the row's position in `rows`. */
export type RowId = string | number;

/** Data type of a column. It decides how the column filters and sorts. */
export type ColumnType = 'text' | 'number' | 'date' | 'boolean';

type Depth = [never, 0, 1, 2];

type Leaf = Date | readonly unknown[] | ((...args: never[]) => unknown);

/** Dot paths into a row type, up to three levels deep: `'name'`, `'address.city'`. */
export type FieldPath<T, D extends number = 3> = [D] extends [never]
    ? never
    : T extends object
      ? {
            [K in keyof T & string]: NonNullable<T[K]> extends Leaf ? K : NonNullable<T[K]> extends object ? K | `${K}.${FieldPath<NonNullable<T[K]>, Depth[D]>}` : K;
        }[keyof T & string]
      : never;
