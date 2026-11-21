import { defineConfig } from '@playwright/test';

/** Visual parity: v3 (npm 3.0.0) and v4 (source) render the same scenarios and must match pixel for pixel. */
export default defineConfig({
    testDir: 'tests',
    outputDir: 'test-results',
    snapshotPathTemplate: 'test-results/baseline/{arg}{ext}',
    fullyParallel: true,
    reporter: [['list']],
    use: {
        baseURL: 'http://localhost:5199',
        viewport: { width: 1280, height: 900 },
        deviceScaleFactor: 1,
        colorScheme: 'light',
    },
    webServer: {
        command: 'pnpm exec vite --port 5199 --strictPort',
        url: 'http://localhost:5199/compare/v4.html',
        reuseExistingServer: true,
        timeout: 60_000,
    },
});
