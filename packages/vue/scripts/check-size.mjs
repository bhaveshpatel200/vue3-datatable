// Fails when the published files grow past their budget (minified + gzipped, as bundlers ship them).
// Raise a budget only on purpose, when a planned feature lands, and say why in the changeset.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { minify } from 'vite';

const BUDGETS = [
    { file: 'dist/index.js', limit: 16 * 1024, minifyJs: true },
    { file: 'dist/style.css', limit: 3 * 1024, minifyJs: false },
];

let failed = false;
for (const { file, limit, minifyJs } of BUDGETS) {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    const code = minifyJs ? (await minify(file, source, { compress: true, mangle: true })).code : source;
    const size = gzipSync(code).length;
    const status = size > limit ? 'OVER' : 'ok';
    if (size > limit) failed = true;
    console.log(`${status.padEnd(4)} ${file}: ${(size / 1024).toFixed(2)} KB of ${(limit / 1024).toFixed(0)} KB (minified + gzipped)`);
}
if (failed) process.exit(1);
