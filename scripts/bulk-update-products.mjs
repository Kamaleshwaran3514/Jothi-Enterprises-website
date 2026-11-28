// Bulk price/stock update from a CSV file.
// Usage:
//   node scripts/bulk-update-products.mjs --template   (writes products-template.csv)
//   edit the CSV, then: node scripts/bulk-update-products.mjs
// CSV columns: slug,price,stock,shortDescription

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const base = 'http://localhost:8080/api/v1';
const csvPath = join(scriptDir, 'products-template.csv');
const template = process.argv.includes('--template');

async function api(method, path, body, token) {
  const r = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}: ${text.slice(0, 200)}`);
  return text && !text.startsWith('%PDF') ? JSON.parse(text) : {};
}

async function adminToken() {
  const mobile = '9812345678';
  await api('POST', '/auth/admin/send-otp', { mobile });
  const lines = readFileSync(join(scriptDir, '..', 'backend', 'target', 'dev-sms-otps.log'), 'utf8').trim().split(/\r?\n/);
  const line = lines[lines.length - 1];
  const otp = line.substring(line.lastIndexOf('OTP=') + 4).trim();
  const res = await api('POST', '/auth/admin/verify-otp', { mobile, otp });
  return res.data.token;
}

const token = await adminToken();
const categories = (await api('GET', '/categories')).data;
const catBySlug = new Map(categories.map((c) => [c.slug, c.id]));

const products = [];
let page = 0;
while (true) {
  const res = await api('GET', `/admin/products?page=${page}&size=100`, undefined, token);
  products.push(...res.data.content);
  if (res.data.last || page > 20) break;
  page++;
}

for (const p of products) {
  const detail = (await api('GET', `/products/${p.slug}`)).data;
  p.detail = detail;
  p.categorySlug = detail.categorySlug;
  p.imageUrl = detail.images?.[0]?.url || p.imageUrl;
}

if (template) {
  const rows = products.map((p) =>
    `${p.slug},${p.price},${p.stock},"${(p.detail?.shortDescription || p.name).replace(/"/g, '""')}"`);
  writeFileSync(csvPath, ['slug,price,stock,shortDescription', ...rows].join('\n') + '\n');
  console.log(`Wrote ${products.length} products to ${csvPath}`);
  process.exit(0);
}

if (!existsSync(csvPath)) {
  console.error('CSV not found. Run with --template first.');
  process.exit(1);
}

const csvLines = readFileSync(csvPath, 'utf8').trim().split(/\r?\n/).slice(1);
let updated = 0;
let failed = 0;
for (const line of csvLines) {
  const match = line.match(/^([^,]+),([^,]+),([^,]+),"(.*)"$/);
  if (!match) { console.log(`SKIP malformed: ${line}`); failed++; continue; }
  const [, slug, priceRaw, stockRaw, description] = match;
  const product = products.find((p) => p.slug === slug.trim());
  if (!product) { console.log(`SKIP unknown slug: ${slug}`); failed++; continue; }
  try {
    await api('PUT', `/admin/products/${product.id}`, {
      name: product.name,
      slug: product.slug,
      categoryId: catBySlug.get(product.categorySlug) ?? null,
      shortDescription: description || product.detail?.shortDescription || product.name,
      description: product.detail?.description || product.name,
      brand: product.detail?.brand || 'Jothi Enterprises',
      price: Number(priceRaw),
      compareAtPrice: null,
      imageUrl: product.imageUrl,
      featured: product.featured,
      newArrival: product.newArrival,
      active: product.active,
    }, token);
    const delta = Number(stockRaw) - product.stock;
    if (delta !== 0) {
      await api('PUT', `/admin/inventory/${product.variantId}?delta=${delta}&notes=bulk-update`,
        undefined, token);
    }
    updated++;
  } catch (e) {
    console.log(`FAIL ${slug}: ${e.message}`);
    failed++;
  }
}
console.log(`DONE updated=${updated} failed=${failed}`);
