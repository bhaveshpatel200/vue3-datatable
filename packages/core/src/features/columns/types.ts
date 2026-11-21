import type { ColumnType, FieldPath } from '../../kernel';

/** The side a column is pinned to. */
export type PinSide = 'left' | 'right';

/** Describes one column of the table. */
export interface ColumnDef<TRow extends object = Record<string, unknown>> {
    /** Path to the value in each row. Dot paths reach nested values: `'address.city'`. */
    readonly field: FieldPath<TRow>;
    /** Header text. */
    readonly title?: string | undefined;
    /** Decides how the column filters and sorts. @default 'text' */
    readonly type?: ColumnType | undefined;
    /** @default true */
    readonly sortable?: boolean | undefined;
    /** @default true */
    readonly filterable?: boolean | undefined;
    /** Include the column in the global search. @default true */
    readonly searchable?: boolean | undefined;
    /** @default false */
    readonly hidden?: boolean | undefined;
    /** CSS width, for example `'200px'` or `'15%'`. */
    readonly width?: string | undefined;
    readonly minWidth?: string | undefined;
    readonly maxWidth?: string | undefined;
    /** Class for the header cell's content. */
    readonly headerClass?: string | undefined;
    /** Class for every body cell of the column. */
    readonly cellClass?: string | undefined;
    /** Turns the raw value into display text. The result is always shown as text, never as HTML. */
    readonly format?: ((value: unknown, row: TRow) => string) | undefined;
    /** @pro Pins the column to one side. Needs `@bhplugin/datatable-pro`. */
    readonly pinned?: PinSide | undefined;
    /** @pro Lets the user resize the column. Needs `@bhplugin/datatable-pro`. @default true */
    readonly resizable?: boolean | undefined;
    /** @pro Lets the user drag the column to a new position. Needs `@bhplugin/datatable-pro`. @default true */
    readonly reorderable?: boolean | undefined;
}

/** A column with every default applied, after the column layout and plugins have run. */
export interface ResolvedColumn<TRow extends object = Record<string, unknown>> {
    readonly field: string;
    readonly title: string;
    readonly type: ColumnType;
    readonly sortable: boolean;
    readonly filterable: boolean;
    readonly searchable: boolean;
    readonly hidden: boolean;
    readonly width: string | undefined;
    readonly minWidth: string | undefined;
    readonly maxWidth: string | undefined;
    readonly headerClass: string;
    readonly cellClass: string;
    readonly format: ((value: unknown, row: TRow) => string) | undefined;
    readonly pinned: PinSide | undefined;
    readonly resizable: boolean;
    readonly reorderable: boolean;
    /** Extra attributes for the header cell, set by plugins (`class`, `style`, `data-*`). */
    readonly headerAttrs: Readonly<Record<string, string>>;
    /** Extra attributes for every body cell of the column, set by plugins. */
    readonly cellAttrs: Readonly<Record<string, string>>;
}

/** User changes to the columns: order, visibility, widths and pinning. */
export interface ColumnLayout {
    /** Field order. Fields not listed keep their definition order, after the listed ones. */
    readonly order: readonly string[];
    /** Visibility overrides by field. Fields not listed use the column's `hidden` setting. */
    readonly visibility: Readonly<Record<string, boolean>>;
    /** Widths in pixels by field. */
    readonly widths: Readonly<Record<string, number>>;
    /** Pin overrides by field. */
    readonly pinned: Readonly<Record<string, PinSide>>;
}

/** The column details the other features need. */
export type ColumnShape = Pick<ResolvedColumn, 'field' | 'type' | 'sortable' | 'filterable' | 'searchable' | 'hidden'>;

export const EMPTY_LAYOUT: ColumnLayout = { order: [], visibility: {}, widths: {}, pinned: {} };
