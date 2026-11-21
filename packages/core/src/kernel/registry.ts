import { warnOnce } from './env';
import { isRecord } from './utils';

/**
 * Version of the plugin contract. Bump it when the plugin hooks, the registry shape or the mount
 * points change in a way that breaks existing plugins.
 */
export const PLUGIN_API_VERSION = 1;

/**
 * App-wide plugin registry, shared through `globalThis` so it also works when two copies of a table
 * package end up installed. `@bhplugin/datatable-pro` writes the same shape without importing this
 * package, so this key and shape are part of the public contract.
 */
const REGISTRY_KEY = Symbol.for('bhplugin.datatable.registry');

/** One call to `registerPlugins()`. */
export interface RegistryEntry {
    readonly apiVersion: number;
    readonly plugins: readonly unknown[];
}

interface Registry {
    entries: RegistryEntry[];
}

function isRegistry(value: unknown): value is Registry {
    return isRecord(value) && Array.isArray(value.entries);
}

function getRegistry(): Registry {
    const host = globalThis as Record<symbol, unknown>;
    const existing = host[REGISTRY_KEY];
    if (isRegistry(existing)) return existing;
    const created: Registry = { entries: [] };
    host[REGISTRY_KEY] = created;
    return created;
}

/** Registers plugins for every table in the app. Call it once at startup. */
export function registerPlugins(plugins: readonly unknown[], apiVersion: number = PLUGIN_API_VERSION): void {
    getRegistry().entries.push({ apiVersion, plugins: [...plugins] });
}

/** The registered plugins this version supports. Logs one warning per unsupported entry. */
export function getRegisteredPlugins(): unknown[] {
    const supported: unknown[] = [];
    for (const entry of getRegistry().entries) {
        if (entry.apiVersion === PLUGIN_API_VERSION) {
            supported.push(...entry.plugins);
        } else {
            warnOnce(`Ignoring plugins built for plugin API v${entry.apiVersion}; this table supports v${PLUGIN_API_VERSION}. Update the table package or the plugin package.`);
        }
    }
    return supported;
}

/** Removes every registered plugin. For tests. */
export function clearRegisteredPlugins(): void {
    getRegistry().entries.length = 0;
}
