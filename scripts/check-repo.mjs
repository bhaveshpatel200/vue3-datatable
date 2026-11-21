// Repository rules that CI enforces. See CONTRIBUTING.md.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const failures = [];

// 1. No package has runtime dependencies: the Vue package is published, and the core and styles
//    are built into it. (Vue is a peer dependency.)
for (const name of readdirSync('packages')) {
    const manifest = JSON.parse(readFileSync(join('packages', name, 'package.json'), 'utf8'));
    if (Object.keys(manifest.dependencies ?? {}).length > 0) {
        failures.push(`${manifest.name}: packages must have no dependencies.`);
    }
}

// 2. No Pro code in the free repository: no license checks and no watermark.
const FORBIDDEN = [/bhdtpro_/, /\bwatermark\b/i, /verifyLicense/, /licenseKey/];
const SOURCE_FILE = /\.(ts|vue|css|js|mjs)$/;

function walk(directory) {
    for (const entry of readdirSync(directory)) {
        const path = join(directory, entry);
        if (statSync(path).isDirectory()) {
            walk(path);
        } else if (SOURCE_FILE.test(path)) {
            const text = readFileSync(path, 'utf8');
            const hit = FORBIDDEN.find((pattern) => pattern.test(text));
            if (hit) failures.push(`${path}: Pro-only code (${hit}) doesn't belong in the free repository.`);
        }
    }
}

for (const name of readdirSync('packages')) {
    walk(join('packages', name, 'src'));
}

if (failures.length > 0) {
    console.error(failures.join('\n'));
    process.exit(1);
}
console.log('Repository checks passed.');
