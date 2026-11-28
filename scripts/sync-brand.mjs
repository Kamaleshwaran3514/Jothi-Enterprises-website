// Copies the canonical Jothi Enterprises brand assets into each Angular app's public folder.
// Run automatically by `prebuild` / `prestart` in both web apps, or manually from the repo root.
// Angular's builder does not allow asset inputs outside an app's workspace root, hence the copy.

import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(repoRoot, 'shared', 'brand');

if (!existsSync(source)) {
  console.error(`Brand source not found: ${source}`);
  process.exit(1);
}

const targets = [
  join(repoRoot, 'apps', 'customer-web', 'public', 'brand'),
  join(repoRoot, 'apps', 'admin-web', 'public', 'brand'),
  join(repoRoot, 'apps', 'mobile', 'public', 'brand'),
];

for (const target of targets) {
  mkdirSync(dirname(target), { recursive: true });
  // Internal documentation stays in the repo; only public-facing assets are shipped.
  cpSync(source, target, {
    recursive: true,
    force: true,
    filter: (entry) => !entry.endsWith('BRAND.md'),
  });
  console.log(`Synced brand assets -> ${target}`);
}
