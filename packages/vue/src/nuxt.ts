// Optional Nuxt module: `modules: ['@bhplugin/vue3-datatable/nuxt']`.
// Written without @nuxt/kit so the package keeps zero dependencies.

const PACKAGE = '@bhplugin/vue3-datatable';

export interface BhDataTableNuxtOptions {
    /** Add the stylesheet to every page. @default true */
    readonly css?: boolean;
}

interface NuxtComponent {
    pascalName: string;
    kebabName: string;
    export: string;
    filePath: string;
    shortPath: string;
    chunkName: string;
    prefetch: boolean;
    preload: boolean;
    global?: boolean;
    mode?: 'client' | 'server' | 'all';
    priority?: number;
}

interface NuxtImport {
    name: string;
    from: string;
}

/** The parts of Nuxt this module uses. */
export interface NuxtLike {
    readonly options: { readonly css: string[] };
    hook(name: 'components:extend', callback: (components: NuxtComponent[]) => void): void;
    hook(name: 'imports:extend', callback: (imports: NuxtImport[]) => void): void;
}

export interface BhDataTableNuxtModule {
    (options: BhDataTableNuxtOptions | undefined, nuxt: NuxtLike): void;
    readonly meta: { readonly name: string; readonly configKey: string };
}

/** Registers `<BhDataTable>` and `useDataTable()` for auto-import, and adds the stylesheet. */
function setup(options: BhDataTableNuxtOptions | undefined, nuxt: NuxtLike): void {
    if (options?.css !== false) nuxt.options.css.push(`${PACKAGE}/style.css`);
    nuxt.hook('components:extend', (components) => {
        components.push({
            pascalName: 'BhDataTable',
            kebabName: 'bh-data-table',
            export: 'BhDataTable',
            filePath: PACKAGE,
            shortPath: PACKAGE,
            chunkName: 'bh-data-table',
            prefetch: false,
            preload: false,
            global: false,
            mode: 'all',
            priority: 0,
        });
    });
    nuxt.hook('imports:extend', (imports) => {
        imports.push({ name: 'useDataTable', from: PACKAGE });
    });
}

const bhDataTableModule: BhDataTableNuxtModule = Object.assign(setup, { meta: { name: PACKAGE, configKey: 'bhDataTable' } });

export default bhDataTableModule;
