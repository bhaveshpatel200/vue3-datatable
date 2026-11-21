import type { ColumnDef, ResolvedColumn } from '../features/columns';
import { getRegisteredPlugins, isRecord, own, warnOnce } from '../kernel';
import type { Cleanup, DataTable, DataTablePlugin, ProFeature, RowStage } from './types';

const PRO_PACKAGE = '@bhplugin/datatable-pro';

const isPlugin = (value: unknown): boolean => isRecord(value) && typeof value.name === 'string' && value.name !== '';

/** App-wide plugins plus the table's own. A table plugin replaces an app-wide one with the same name. */
export function resolvePlugins<TRow extends object>(local: readonly DataTablePlugin<TRow>[] | undefined): DataTablePlugin<TRow>[] {
    const byName = new Map<string, DataTablePlugin<TRow>>();
    for (const candidate of [...getRegisteredPlugins(), ...(local ?? [])]) {
        if (isPlugin(candidate)) {
            const plugin = candidate as DataTablePlugin<TRow>;
            byName.set(plugin.name, plugin);
        }
    }
    return [...byName.values()];
}

/** Warns once for each Pro feature that was asked for but that no plugin provides. */
export function warnMissingPro<TRow extends object>(requested: readonly ProFeature[] | undefined, defs: readonly ColumnDef<TRow>[], plugins: readonly DataTablePlugin<TRow>[]): void {
    const wanted = new Set(requested ?? []);
    if (defs.some((def) => def.pinned !== undefined)) wanted.add('pinnableColumns');
    const provided = new Set(plugins.flatMap((plugin) => plugin.provides ?? []));
    for (const feature of wanted) {
        if (!provided.has(feature)) warnOnce(`"${feature}" needs ${PRO_PACKAGE}. Install it and call registerPro() once at startup.`);
    }
}

/** Starts every plugin. A plugin that throws is skipped; the table keeps working. */
export function setupPlugins<TRow extends object>(plugins: readonly DataTablePlugin<TRow>[], table: DataTable<TRow>): Cleanup[] {
    return plugins.flatMap((plugin) => {
        try {
            const result = plugin.setup?.(table);
            return typeof result === 'function' ? [result as Cleanup] : [];
        } catch (error) {
            console.error(`[@bhplugin/datatable] The plugin "${plugin.name}" failed to start.`, error);
            return [];
        }
    });
}

export function runColumnTransforms<TRow extends object>(plugins: readonly DataTablePlugin<TRow>[], columns: readonly ResolvedColumn<TRow>[], table: DataTable<TRow>): readonly ResolvedColumn<TRow>[] {
    return plugins.reduce((current, plugin) => plugin.transformColumns?.(current, table) ?? current, columns);
}

export function runRowStage<TRow extends object>(plugins: readonly DataTablePlugin<TRow>[], rows: readonly TRow[], stage: RowStage, table: DataTable<TRow>): readonly TRow[] {
    return plugins.reduce((current, plugin) => plugin.transformRows?.(current, stage, table) ?? current, rows);
}

/** Calls the first plugin method with this name, passing the table first. Warns once when no plugin has it. */
export function callPluginApi<TRow extends object>(plugins: readonly DataTablePlugin<TRow>[], table: DataTable<TRow>, method: string, args: readonly unknown[]): unknown {
    for (const plugin of plugins) {
        const fn = plugin.api ? own(plugin.api, method) : undefined;
        if (typeof fn === 'function') return (fn as (...values: readonly unknown[]) => unknown)(table, ...args);
    }
    warnOnce(`${method}() needs ${PRO_PACKAGE}. Install it and call registerPro() once at startup.`);
    return undefined;
}
