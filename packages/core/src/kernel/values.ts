const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

const pad = (value: number, length: number): string => String(value).padStart(length, '0');

/**
 * A `YYYY-MM-DD` key for date comparisons, or `''` when the value isn't a date.
 *
 * Strings that start with an ISO date use that date as written, so `'2024-03-01'` never shifts by a
 * day in time zones west of UTC. `Date` objects and timestamps use the local calendar date.
 */
export function toDateKey(value: unknown): string {
    if (typeof value === 'string') {
        const match = ISO_DATE.exec(value);
        if (match) return match[0];
    }
    if (typeof value !== 'string' && typeof value !== 'number' && !(value instanceof Date)) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** Text for comparisons and export. `null`, `undefined` and objects other than dates become `''`. */
export function toText(value: unknown): string {
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
    if (value instanceof Date) return toDateKey(value);
    return '';
}

/** A finite number, or `undefined`. Strings are read like `parseFloat`: `'12.5 kg'` gives 12.5. */
export function toNumber(value: unknown): number | undefined {
    let parsed = Number.NaN;
    if (typeof value === 'number') parsed = value;
    else if (typeof value === 'string') parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : undefined;
}

/** True for `null`, `undefined` and `''`. */
export function isEmptyValue(value: unknown): boolean {
    return value === null || value === undefined || value === '';
}
