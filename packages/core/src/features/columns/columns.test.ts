import { describe, expect, it } from 'vitest';
import { EMPTY_LAYOUT, resolveColumn, resolveColumns, sanitizeColumnLayout } from '.';
import type { ColumnDef } from '.';

describe('resolveColumn', () => {
    it('applies the v3 defaults', () => {
        const column = resolveColumn({ field: 'name' }, EMPTY_LAYOUT);
        expect(column).toMatchObject({ field: 'name', title: '', type: 'text', sortable: true, filterable: true, searchable: true, hidden: false });
    });

    it('keeps explicit values and ignores undefined ones', () => {
        const column = resolveColumn({ field: 'age', title: 'Age', type: 'number', sortable: false, hidden: undefined }, EMPTY_LAYOUT);
        expect(column).toMatchObject({ title: 'Age', type: 'number', sortable: false, hidden: false });
    });

    it('lets the layout override visibility and pinning', () => {
        const layout = { ...EMPTY_LAYOUT, visibility: { name: false }, pinned: { name: 'right' as const } };
        const column = resolveColumn({ field: 'name', pinned: 'left' }, layout);
        expect(column.hidden).toBe(true);
        expect(column.pinned).toBe('right');
    });

    it('treats a field named like an Object method as an ordinary field', () => {
        const column = resolveColumn({ field: 'constructor' }, EMPTY_LAYOUT);
        expect(column.hidden).toBe(false);
    });
});

describe('resolveColumns', () => {
    const defs: ColumnDef[] = [{ field: 'a' }, { field: 'b' }, { field: 'c' }];

    it('keeps definition order without a layout', () => {
        expect(resolveColumns(defs, EMPTY_LAYOUT).map((c) => c.field)).toEqual(['a', 'b', 'c']);
    });

    it('puts listed fields first and keeps the rest in definition order', () => {
        expect(resolveColumns(defs, { ...EMPTY_LAYOUT, order: ['c'] }).map((c) => c.field)).toEqual(['c', 'a', 'b']);
    });
});

describe('sanitizeColumnLayout', () => {
    const fields = new Set(['name', 'age']);

    it('returns an empty layout for non-objects', () => {
        expect(sanitizeColumnLayout('nope', fields)).toEqual({ order: [], visibility: {}, widths: {}, pinned: {} });
    });

    it('drops unknown fields, duplicates and invalid values', () => {
        const layout = sanitizeColumnLayout(
            {
                order: ['age', 'age', 'ghost', 3],
                visibility: { name: false, age: 'yes', ghost: true },
                widths: { name: 120, age: Number.POSITIVE_INFINITY },
                pinned: { name: 'left', age: 'top' },
            },
            fields,
        );
        expect(layout.order).toEqual(['age']);
        expect({ ...layout.visibility }).toEqual({ name: false });
        expect({ ...layout.widths }).toEqual({ name: 120 });
        expect({ ...layout.pinned }).toEqual({ name: 'left' });
    });

    it('rejects widths outside 20–4000 px', () => {
        expect({ ...sanitizeColumnLayout({ widths: { name: 5, age: 99999 } }, fields).widths }).toEqual({});
    });

    it('ignores prototype keys from parsed JSON', () => {
        const hostile: unknown = JSON.parse('{"visibility":{"__proto__":{"polluted":true},"name":true}}');
        const layout = sanitizeColumnLayout(hostile, new Set(['name', '__proto__']));
        expect({ ...layout.visibility }).toEqual({ name: true });
        expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    });
});
