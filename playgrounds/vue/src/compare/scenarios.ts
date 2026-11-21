/**
 * The visual states compared between v3 and v4. Each page reads `?s=<name>` and renders one table;
 * the Playwright test does the clicks (filter menu, checkboxes, pages) the same way on both.
 */
export interface Scenario {
    readonly striped?: boolean;
    readonly hover?: boolean;
    readonly bordered?: boolean;
    readonly compact?: boolean;
    readonly selectable?: boolean;
    readonly sortable?: boolean;
    readonly columnFilter?: boolean;
    readonly stickyHeader?: boolean;
    readonly stickyFirstColumn?: boolean;
    readonly cloneHeaderInFooter?: boolean;
    readonly loading?: boolean;
    readonly pagination?: boolean;
    readonly rows?: 'all' | 'empty';
    readonly page?: number;
    readonly sort?: { readonly field: string; readonly direction: 'asc' | 'desc' };
}

export const SCENARIOS: Readonly<Record<string, Scenario>> = {
    default: {},
    plain: { striped: false, hover: false },
    bordered: { bordered: true },
    compact: { compact: true },
    'all-skins': { bordered: true, compact: true },
    sortable: { sortable: true, sort: { field: 'name', direction: 'desc' } },
    filters: { columnFilter: true, sortable: true },
    checkbox: { selectable: true },
    sticky: { stickyHeader: true, stickyFirstColumn: true, selectable: true },
    footer: { cloneHeaderInFooter: true, columnFilter: true, selectable: true },
    'loading-empty': { loading: true, rows: 'empty' },
    'loading-rows': { loading: true },
    empty: { rows: 'empty' },
    'middle-page': { page: 3 },
    'last-page': { page: 6 },
    'no-pagination': { pagination: false },
};

export function currentScenario(): { name: string; scenario: Scenario } {
    const name = new URLSearchParams(window.location.search).get('s') ?? 'default';
    return { name, scenario: SCENARIOS[name] ?? {} };
}
