import { getValue, toText } from '../../kernel';
import type { CsvColumn, CsvOptions } from './types';

/** Text starting with these characters could run as a formula in Excel or Sheets. */
const FORMULA_START = /^[=+\-@\t\r]/;
const NEEDS_QUOTES = /["\r\n]/;
const VALID_DELIMITER = /^[^"\r\n]$/;

/**
 * One CSV cell. Text that a spreadsheet could read as a formula gets a leading `'`, so it shows as
 * text. Numbers are left alone, so `-5` stays a number.
 */
export function escapeCsvValue(value: unknown, delimiter = ','): string {
    const text = toText(value);
    const safe = typeof value === 'string' && FORMULA_START.test(text) ? `'${text}` : text;
    return safe.includes(delimiter) || NEEDS_QUOTES.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function cellValue<TRow extends object>(row: TRow, column: CsvColumn<TRow>): unknown {
    const raw = getValue(row, column.field);
    return column.format ? column.format(raw, row) : raw;
}

/** Turns rows into CSV text, with `\r\n` line endings. */
export function toCsv<TRow extends object>(rows: readonly TRow[], columns: readonly CsvColumn<TRow>[], options: CsvOptions = {}): string {
    const delimiter = options.delimiter !== undefined && VALID_DELIMITER.test(options.delimiter) ? options.delimiter : ',';
    const line = (values: readonly unknown[]): string => values.map((value) => escapeCsvValue(value, delimiter)).join(delimiter);
    const lines = rows.map((row) => line(columns.map((column) => cellValue(row, column))));
    if (options.includeHeader ?? true) lines.unshift(line(columns.map((column) => column.title || column.field)));
    return lines.join('\r\n');
}
