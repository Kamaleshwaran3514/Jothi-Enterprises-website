// Fast pre-deploy smoke test for the compiled Worker bundle.
// Catches an empty/partial build or a missing critical route before production deploy.
import { readFileSync } from 'node:fs';

const bundle = readFileSync(new URL('./dist-worker/worker.js', import.meta.url), 'utf8');
const required = [
  '/health',
  '/auth/google/verify',
  '/products',
  '/orders',
  '/admin/orders',
  '/admin/notifications',
  '/admin/weekly-report',
  'ORDER_CANCELLED',
  'LOW_STOCK',
];

const missing = required.filter((token) => !bundle.includes(token));
if (missing.length) {
  console.error(`Worker smoke test FAILED. Missing: ${missing.join(', ')}`);
  process.exit(1);
}
console.log(`Worker smoke test passed (${required.length} checks, ${bundle.length} bytes).`);
