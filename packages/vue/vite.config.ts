import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import dts from 'vite-plugin-dts';
import { transform } from 'lightningcss';

const STYLES = fileURLToPath(new URL('../styles/src/datatable.css', import.meta.url));

/** Ships the shared stylesheet, minified, as `dist/style.css`. No browser targets, so modern syntax stays as written. */
const copyStyles = (): Plugin => ({
    name: 'bh-copy-styles',
    generateBundle() {
        const { code } = transform({ filename: 'style.css', code: readFileSync(STYLES), minify: true });
        this.emitFile({ type: 'asset', fileName: 'style.css', source: code });
    },
});

export default defineConfig({
    plugins: [
        vue(),
        dts({
            tsconfigPath: './tsconfig.build.json',
            processor: 'vue',
            // The core is private, so its types are copied into this package's declarations.
            bundleTypes: { bundledPackages: ['@bhplugin/datatable-core'] },
        }),
        copyStyles(),
    ],
    build: {
        lib: { entry: { index: 'src/index.ts', nuxt: 'src/nuxt.ts' }, formats: ['es'] },
        rolldownOptions: { external: ['vue'] },
        minify: true,
        sourcemap: false,
        emptyOutDir: true,
    },
});
