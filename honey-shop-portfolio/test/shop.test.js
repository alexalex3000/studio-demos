import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('honey catalog data is well-formed and references local assets', () => {
  const { CATEGORIES, PRODUCTS } = globalThis.HONEY_DATA;
  assert.ok(Array.isArray(CATEGORIES) && CATEGORIES.length >= 4);
  assert.ok(Array.isArray(PRODUCTS) && PRODUCTS.length >= 6);

  const catIds = new Set(CATEGORIES.map((c) => c.id));
  for (const product of PRODUCTS) {
    assert.ok(product.id && product.name && product.description);
    assert.ok(catIds.has(product.category), `Unknown category ${product.category}`);
    assert.ok(Array.isArray(product.variants) && product.variants.length > 0);
    for (const v of product.variants) {
      assert.ok(v.weight && typeof v.price === 'number' && v.price > 0);
    }
    const assetPath = path.resolve(rootDir, product.image);
    assert.ok(fs.existsSync(assetPath), `Missing image asset: ${product.image}`);
  }
});

test('index.html contains brand name, cart drawer, and contacts section', () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert.match(html, /У Николая и Петра/);
  assert.match(html, /id="products-grid"/);
  assert.match(html, /id="cart-drawer-backdrop"/);
  assert.match(html, /id="contacts"/);
});
