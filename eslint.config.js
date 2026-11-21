import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    { ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**'] },
    js.configs.recommended,
    ...tseslint.configs.strictTypeChecked,
    ...tseslint.configs.stylisticTypeChecked,
    {
        languageOptions: {
            globals: { ...globals.browser },
            parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
        },
        rules: {
            // Size and complexity limits (CONTRIBUTING.md, "Keeping the code clean").
            complexity: ['error', 10],
            'max-depth': ['error', 3],
            'max-params': ['error', 4],
            'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],
            'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
            // Security rules (SECURITY.md).
            'no-eval': 'error',
            'no-implied-eval': 'error',
            'no-new-func': 'error',
            'no-console': ['error', { allow: ['warn', 'error'] }],
            '@typescript-eslint/consistent-type-imports': 'error',
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
            '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
        },
    },
    {
        // The core is framework-free and never touches the DOM or the network.
        files: ['packages/core/src/**/*.ts'],
        rules: {
            'no-restricted-globals': ['error', 'window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'],
        },
    },
    {
        // Import boundaries: the kernel imports nothing from features or the table.
        files: ['packages/core/src/kernel/**/*.ts'],
        rules: {
            'no-restricted-imports': ['error', { patterns: [{ regex: '^\\.\\./', message: 'The kernel imports nothing from features or the table.' }] }],
        },
    },
    {
        // Import boundaries: a feature imports only the kernel, never another feature or the table.
        files: ['packages/core/src/features/**/*.ts'],
        rules: {
            'no-restricted-imports': ['error', { patterns: [{ regex: '^\\.\\./(?!\\.\\./kernel(/|$))', message: 'Features import only the kernel, never another feature or the table.' }] }],
        },
    },
    {
        // The framework packages import the core only through its public entry.
        files: ['packages/vue/src/**/*.{ts,vue}'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    patterns: [
                        { regex: '^@bhplugin/datatable-core/(?!testing$)', message: 'Import the core only from "@bhplugin/datatable-core".' },
                        { regex: 'core/src', message: 'Import the core only from "@bhplugin/datatable-core".' },
                    ],
                },
            ],
        },
    },
    // Vue components: the Vue style guide (recommended), no HTML injection. Type safety comes from vue-tsc.
    ...pluginVue.configs['flat/recommended'].map((config) => ({ ...config, files: ['**/*.vue'] })),
    {
        files: ['**/*.vue'],
        extends: [tseslint.configs.disableTypeChecked],
        languageOptions: { parserOptions: { parser: tseslint.parser, extraFileExtensions: ['.vue'], projectService: false } },
        rules: {
            'vue/no-v-html': 'error',
            'vue/no-mutating-props': 'error',
            'vue/html-indent': ['error', 4],
            'vue/max-attributes-per-line': 'off',
            'vue/singleline-html-element-content-newline': 'off',
            'vue/html-self-closing': 'off',
            'vue/require-default-prop': 'off',
            'vue/attribute-hyphenation': 'off',
            'vue/v-on-event-hyphenation': 'off',
            'vue/html-closing-bracket-newline': 'off',
            'vue/multiline-html-element-content-newline': 'off',
            'vue/one-component-per-file': 'error',
        },
    },
    {
        files: ['**/*.test.ts'],
        rules: {
            'max-lines': 'off',
            'max-lines-per-function': 'off',
            '@typescript-eslint/no-non-null-assertion': 'off',
        },
    },
    {
        files: ['**/*.js', '**/*.mjs', '*.config.ts'],
        extends: [tseslint.configs.disableTypeChecked],
        languageOptions: { globals: { ...globals.node } },
    },
    {
        // Command-line scripts report their result on the console.
        files: ['scripts/**/*.mjs', 'packages/*/scripts/**/*.mjs'],
        rules: { 'no-console': 'off' },
    },
);
