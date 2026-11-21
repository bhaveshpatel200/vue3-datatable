import type { ColumnType } from '../../kernel';

/** How a column filter compares cells with its value. `'none'` means no filter. */
export type FilterCondition =
    'none' | 'contains' | 'notContains' | 'equals' | 'notEquals' | 'startsWith' | 'endsWith' | 'greaterThan' | 'greaterThanOrEqual' | 'lessThan' | 'lessThanOrEqual' | 'isEmpty' | 'isNotEmpty';

export type FilterValue = string | number | boolean;

export interface ColumnFilter {
    readonly condition: FilterCondition;
    readonly value?: FilterValue | undefined;
}

/** Column filters by field. */
export type ColumnFilters = Readonly<Record<string, ColumnFilter>>;

/** A change to one column filter. Leave out what shouldn't change. */
export interface FilterPatch {
    readonly condition?: FilterCondition | undefined;
    readonly value?: FilterValue | undefined;
}

/** The column details filtering needs. */
export interface FilterableColumn {
    readonly field: string;
    readonly type: ColumnType;
    readonly filterable: boolean;
}
