import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        projects: [
            { test: { name: 'core', include: ['packages/core/src/**/*.test.ts'], environment: 'node' } },
            { plugins: [vue()], test: { name: 'vue', include: ['packages/vue/src/**/*.test.ts'], environment: 'happy-dom' } },
        ],
        coverage: {
            provider: 'v8',
            include: ['packages/core/src/**/*.ts', 'packages/vue/src/**/*.{ts,vue}'],
            exclude: ['**/*.test.ts', '**/index.ts', '**/types.ts', 'packages/vue/src/nuxt.ts'],
            thresholds: { lines: 90, functions: 90, statements: 90, branches: 85 },
        },
    },
});
