-- Phase 2 seed catalogue for Jothi Enterprises.
-- display_price is a denormalised sortable/filterable price kept in sync with the active variant.

ALTER TABLE products ADD COLUMN display_price DECIMAL(12,2) NOT NULL DEFAULT 0;

INSERT INTO categories (name, slug, description, image_url, is_active, sort_order) VALUES
  ('Powders', 'powders', 'Root and spice powders, ground fresh.', '/brand/products/ashwagandha-powder.svg', TRUE, 1),
  ('Oils', 'oils', 'Cold-pressed botanical oils.', '/brand/products/neem-oil.svg', TRUE, 2),
  ('Teas', 'teas', 'Caffeine-free herbal infusions.', '/brand/products/tulsi-tea.svg', TRUE, 3),
  ('Skin care', 'skin-care', 'Gentle botanical skin care.', '/brand/products/aloe-gel.svg', TRUE, 4),
  ('Wellness', 'wellness', 'Everyday natural nourishment.', '/brand/products/forest-honey.svg', TRUE, 5);

INSERT INTO products (category_id, name, slug, short_description, description, brand, display_price,
                      is_active, is_featured, is_new_arrival)
SELECT c.id, x.name, x.slug, x.short_description, x.description, 'Jothi Enterprises', x.price,
       TRUE, x.featured, x.new_arrival
FROM categories c
JOIN (
  SELECT 'powders' AS cat, 'Ashwagandha Root Powder' AS name, 'ashwagandha-root-powder' AS slug,
         'Certified organic root powder for calm, strength and everyday resilience.' AS short_description,
         ' finely ground ashwagandha root, packed for freshness. Use as part of your daily wellness routine.' AS description,
         CAST(349.00 AS DECIMAL(12,2)) AS price, TRUE AS featured, FALSE AS new_arrival
  UNION ALL SELECT 'oils', 'Cold-Pressed Neem Oil', 'cold-pressed-neem-oil',
         'Pure, cold-pressed neem for skin, hair and household care.',
         'Cold-pressed from neem seeds with no added fillers or fragrance.',
         CAST(279.00 AS DECIMAL(12,2)), TRUE, FALSE
  UNION ALL SELECT 'teas', 'Tulsi Herbal Tea', 'tulsi-herbal-tea',
         'A soothing infusion of sacred tulsi leaves — caffeine free.',
         'A fragrant, caffeine-free infusion of handpicked tulsi leaves.',
         CAST(199.00 AS DECIMAL(12,2)), FALSE, TRUE
  UNION ALL SELECT 'powders', 'Pure Turmeric Powder', 'pure-turmeric-powder',
         'Sun-dried, stone-ground turmeric with full natural colour and aroma.',
         'Stone-ground from sun-dried turmeric root for natural colour, aroma and warmth.',
         CAST(229.00 AS DECIMAL(12,2)), TRUE, FALSE
  UNION ALL SELECT 'skin-care', 'Aloe Vera Gel', 'aloe-vera-gel',
         'Lightweight, non-sticky gel for daily hydration and soothing care.',
         'A lightweight gel made from aloe vera leaf, suitable for everyday use.',
         CAST(259.00 AS DECIMAL(12,2)), FALSE, TRUE
  UNION ALL SELECT 'wellness', 'Raw Forest Honey', 'raw-forest-honey',
         'Unprocessed honey collected from forest apiaries — rich and aromatic.',
         'Raw, unprocessed honey with its natural aroma and texture preserved.',
         CAST(399.00 AS DECIMAL(12,2)), TRUE, TRUE
) x ON x.cat = c.slug;

INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary)
SELECT p.id, x.image_url, p.name, 0, TRUE
FROM products p
JOIN (
  SELECT 'ashwagandha-root-powder' AS slug, '/brand/products/ashwagandha-powder.svg' AS image_url
  UNION ALL SELECT 'cold-pressed-neem-oil', '/brand/products/neem-oil.svg'
  UNION ALL SELECT 'tulsi-herbal-tea', '/brand/products/tulsi-tea.svg'
  UNION ALL SELECT 'pure-turmeric-powder', '/brand/products/turmeric-powder.svg'
  UNION ALL SELECT 'aloe-vera-gel', '/brand/products/aloe-gel.svg'
  UNION ALL SELECT 'raw-forest-honey', '/brand/products/forest-honey.svg'
) x ON x.slug = p.slug;

INSERT INTO product_variants (product_id, sku, name, price, compare_at_price, weight_grams, is_active)
SELECT p.id, x.sku, 'Standard', x.price, x.compare_at_price, x.weight, TRUE
FROM products p
JOIN (
  SELECT 'ashwagandha-root-powder' AS slug, 'JE-ASH-100' AS sku, CAST(349.00 AS DECIMAL(12,2)) AS price,
         CAST(449.00 AS DECIMAL(12,2)) AS compare_at_price, 100 AS weight
  UNION ALL SELECT 'cold-pressed-neem-oil', 'JE-NEEM-50', CAST(279.00 AS DECIMAL(12,2)), NULL, 50
  UNION ALL SELECT 'tulsi-herbal-tea', 'JE-TULSI-25', CAST(199.00 AS DECIMAL(12,2)), CAST(249.00 AS DECIMAL(12,2)), 40
  UNION ALL SELECT 'pure-turmeric-powder', 'JE-TUR-200', CAST(229.00 AS DECIMAL(12,2)), NULL, 200
  UNION ALL SELECT 'aloe-vera-gel', 'JE-ALOE-100', CAST(259.00 AS DECIMAL(12,2)), NULL, 100
  UNION ALL SELECT 'raw-forest-honey', 'JE-HONEY-250', CAST(399.00 AS DECIMAL(12,2)), CAST(459.00 AS DECIMAL(12,2)), 250
) x ON x.slug = p.slug;

INSERT INTO inventory (variant_id, quantity_available, quantity_reserved, low_stock_threshold)
SELECT v.id, x.qty, 0, 5
FROM product_variants v
JOIN (
  SELECT 'JE-ASH-100' AS sku, 40 AS qty
  UNION ALL SELECT 'JE-NEEM-50', 32
  UNION ALL SELECT 'JE-TULSI-25', 60
  UNION ALL SELECT 'JE-TUR-200', 25
  UNION ALL SELECT 'JE-ALOE-100', 18
  UNION ALL SELECT 'JE-HONEY-250', 22
) x ON x.sku = v.sku;
