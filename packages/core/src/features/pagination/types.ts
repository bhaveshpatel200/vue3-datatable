export interface PaginationInput {
    /** Rows across all pages. */
    readonly total: number;
    /** Requested page (1-based). Out-of-range pages are clamped. */
    readonly page: number;
    readonly pageSize: number;
    /** How many page-number buttons to show at most. */
    readonly windowSize: number;
    /** When `false`, everything is on one page. */
    readonly enabled: boolean;
}

export interface PaginationInfo {
    /** Current page (1-based), clamped to `1..maxPage`. */
    readonly page: number;
    readonly pageSize: number;
    readonly maxPage: number;
    /** Position of the first row on the page (1-based), or 0 when there are no rows. */
    readonly start: number;
    /** Position of the last row on the page. */
    readonly end: number;
    /** Page numbers to show as buttons. */
    readonly pages: readonly number[];
}
