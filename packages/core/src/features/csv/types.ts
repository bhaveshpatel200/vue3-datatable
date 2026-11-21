/** The column details CSV export needs. */
export interface CsvColumn<TRow extends object> {
    readonly field: string;
    readonly title: string;
    readonly format: ((value: unknown, row: TRow) => string) | undefined;
}

export interface CsvOptions {
    /** Field separator. One character; quotes and line breaks aren't allowed. @default ',' */
    readonly delimiter?: string | undefined;
    /** Add a first line with the column titles. @default true */
    readonly includeHeader?: boolean | undefined;
}
