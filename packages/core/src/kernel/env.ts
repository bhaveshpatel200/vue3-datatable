declare const process: { readonly env: { readonly NODE_ENV?: string } };

/**
 * True in development builds.
 *
 * Bundlers replace `process.env.NODE_ENV` at build time. Without a bundler (for example a plain
 * `<script type="module">`), `process` doesn't exist and this returns `false`.
 */
export function isDev(): boolean {
    try {
        return process.env.NODE_ENV !== 'production';
    } catch {
        return false;
    }
}

const warned = new Set<string>();

/** Logs a development-only warning, once per distinct message. */
export function warnOnce(message: string): void {
    if (!isDev() || warned.has(message)) return;
    warned.add(message);
    console.warn(`[@bhplugin/datatable] ${message}`);
}

/** Forgets which warnings were logged. For tests. */
export function resetWarnings(): void {
    warned.clear();
}
