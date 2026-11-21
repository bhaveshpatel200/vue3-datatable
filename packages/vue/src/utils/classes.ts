/** Anything Vue accepts in `:class`. */
export type ClassValue = string | readonly ClassValue[] | Readonly<Record<string, boolean>> | null | undefined;

/** A class value, or a function that returns one for each row. */
export type RowClass<TRow> = ClassValue | ((row: TRow) => ClassValue);

export function classFor<TRow>(value: RowClass<TRow>, row: TRow): ClassValue {
    return typeof value === 'function' ? value(row) : value;
}
