import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

const from = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
    plugins: [vue()],
    resolve: {
        // Use the source, so changes show up at once.
        alias: [
            { find: /^@bhplugin\/vue3-datatable\/style\.css$/, replacement: from('../../packages/styles/src/datatable.css') },
            { find: /^@bhplugin\/vue3-datatable$/, replacement: from('../../packages/vue/src/index.ts') },
        ],
    },
    build: {
        rolldownOptions: {
            input: { main: from('index.html'), compare: from('compare/index.html'), v3: from('compare/v3.html'), v4: from('compare/v4.html') },
        },
    },
    server: { port: 5173, strictPort: true },
    preview: { port: 4173, strictPort: true },
});
