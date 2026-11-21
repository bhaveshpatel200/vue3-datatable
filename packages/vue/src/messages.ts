import type { FilterCondition } from '@bhplugin/datatable-core';

/** Every text the table shows or reads out to screen readers. `{0}`, `{1}`, … are replaced with values. */
export interface DataTableMessages {
    /** `{0}` is the first row on the page, `{1}` the last, `{2}` the total. */
    readonly paginationInfo: string;
    readonly noData: string;
    readonly filterAll: string;
    readonly filterTrue: string;
    readonly filterFalse: string;
    /** Labels for the filter conditions in the column filter menu. */
    readonly conditions: Readonly<Record<FilterCondition, string>>;
    readonly selectAllRows: string;
    readonly selectRow: string;
    /** `{0}` is the column title. */
    readonly filterColumn: string;
    /** `{0}` is the column title. */
    readonly filterConditions: string;
    readonly pagination: string;
    readonly firstPage: string;
    readonly previousPage: string;
    readonly nextPage: string;
    readonly lastPage: string;
    /** `{0}` is the page number. */
    readonly page: string;
    readonly pageSize: string;
    readonly loading: string;
}

/** Messages to override. Anything left out keeps its English default. */
export type DataTableMessagesInput = Partial<Omit<DataTableMessages, 'conditions'>> & {
    readonly conditions?: Partial<Readonly<Record<FilterCondition, string>>> | undefined;
};

export const DEFAULT_MESSAGES: DataTableMessages = {
    paginationInfo: 'Showing {0} to {1} of {2} entries',
    noData: 'No data available',
    filterAll: 'All',
    filterTrue: 'True',
    filterFalse: 'False',
    conditions: {
        none: 'No filter',
        contains: 'Contain',
        notContains: 'Not contain',
        equals: 'Equal',
        notEquals: 'Not equal',
        startsWith: 'Starts with',
        endsWith: 'Ends with',
        greaterThan: 'Greater than',
        greaterThanOrEqual: 'Greater than or equal',
        lessThan: 'Less than',
        lessThanOrEqual: 'Less than or equal',
        isEmpty: 'Is null',
        isNotEmpty: 'Not null',
    },
    selectAllRows: 'Select all rows on this page',
    selectRow: 'Select row',
    filterColumn: 'Filter {0}',
    filterConditions: 'Filter conditions for {0}',
    pagination: 'Pagination',
    firstPage: 'First page',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    lastPage: 'Last page',
    page: 'Page {0}',
    pageSize: 'Rows per page',
    loading: 'Loading',
};

/** The defaults with `input` applied on top. */
export function resolveMessages(input: DataTableMessagesInput | undefined): DataTableMessages {
    if (!input) return DEFAULT_MESSAGES;
    return { ...DEFAULT_MESSAGES, ...input, conditions: { ...DEFAULT_MESSAGES.conditions, ...input.conditions } };
}

/** Replaces `{0}`, `{1}`, … in `template`. Placeholders without a value stay as written. */
export function formatMessage(template: string, ...values: readonly (string | number)[]): string {
    return template.replace(/\{(\d)\}/g, (match, index: string) => {
        const value = values[Number(index)];
        return value === undefined ? match : String(value);
    });
}
