/** The column details the global search needs. */
export interface SearchableColumn {
    readonly field: string;
    readonly searchable: boolean;
    readonly hidden: boolean;
}
