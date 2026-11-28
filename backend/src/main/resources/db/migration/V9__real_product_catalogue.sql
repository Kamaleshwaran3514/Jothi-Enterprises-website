-- Real product catalogue from the supplied product photographs.
-- Prices are placeholders and can be edited in the admin panel.

INSERT INTO categories (name, slug, description, image_url, is_active, sort_order)
SELECT 'Bath & Body', 'bath-body', 'Herbal bathing bars and daily body care.', '/brand/products/neem-soap.jpg', TRUE, 6
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'bath-body');

INSERT INTO categories (name, slug, description, image_url, is_active, sort_order)
SELECT 'Hair Care', 'hair-care', 'Natural hair oils, shampoos and hair therapy.', '/brand/products/alopecs-hair-oil.png', TRUE, 7
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'hair-care');

INSERT INTO categories (name, slug, description, image_url, is_active, sort_order)
SELECT 'Health Drinks', 'health-drinks', 'Ayurvedic juices and concentrated wellness drinks.', '/brand/products/aloe-red-drink.jpg', TRUE, 8
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'health-drinks');

INSERT INTO categories (name, slug, description, image_url, is_active, sort_order)
SELECT 'Fragrance', 'fragrance', 'Everyday body sprays and fragrances.', '/brand/products/dream-body-spray.jpg', TRUE, 9
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'fragrance');

INSERT INTO products (category_id, name, slug, short_description, description, brand, display_price,
                      is_active, is_featured, is_new_arrival)
SELECT c.id, x.name, x.slug, x.short_description, x.description, 'Jothi Enterprises', x.price,
       TRUE, x.featured, x.new_arrival
FROM categories c
JOIN (
  SELECT 'skin-care' AS cat, 'Anti Pimple Cream' AS name, 'anti-pimple-cream' AS slug,
         'pH-balanced anti-acne cream for clear, healthy-looking skin.' AS short_description,
         'A paraben-free anti-pimple cream with neem and natural extracts for oily, acne-prone skin.' AS description,
         CAST(299.00 AS DECIMAL(12,2)) AS price, TRUE AS featured, TRUE AS new_arrival
  UNION ALL SELECT 'skin-care', 'Melasma Cream', 'melasma-cream',
         'Even skin tone cream for blemishes and pigmentation.',
         'Papaya-enriched cream that helps reduce blemishes, brighten skin and even out pigmentation.',
         CAST(349.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'skin-care', 'Awesome Fairness Cream', 'awesome-fairness-cream',
         'Oil-free fairness cream with four advance benefits.',
         'A light, oil-free fairness cream that helps reduce dark spots and visibly brighten the skin.',
         CAST(399.00 AS DECIMAL(12,2)), TRUE, FALSE
  UNION ALL SELECT 'health-drinks', 'Aloe Red Concentrated Drink', 'aloe-red-drink',
         'Concentrated aloe vera drink with honey and ashwagandha.',
         'A sugar-free ayurvedic concentrate with red aloe, honey and ashwagandha for everyday wellness.',
         CAST(449.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'health-drinks', 'Wheat Grass Drinking Gel', 'wheatgrass-drinking-gel',
         'Natural wheat grass gel for detox and daily energy.',
         'A 100% natural wheat grass drinking gel with no added sugar or preservatives.',
         CAST(399.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'health-drinks', 'Sea Buckthorn Premium Juice', 'sea-buckthorn-juice',
         'Omega-rich sea buckthorn juice for immunity and skin.',
         'Premium sugar-free sea buckthorn juice, rich in Omega 3, 6, 7 and 9.',
         CAST(499.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'health-drinks', 'Diabo Care Juice', 'diabo-care-juice',
         'Ayurvedic juice to support healthy blood sugar levels.',
         'A herbal juice with bitter melon and natural extracts to support diabetes management.',
         CAST(549.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'skin-care', 'Ubtan Face Wash', 'ubtan-face-wash',
         'Herbal ubtan face wash for tan removal and glowing skin.',
         'A paraben-free ubtan face wash with turmeric, saffron and natural extracts for all skin types.',
         CAST(249.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'skin-care', 'Flabia Sunscreen SPF 60', 'flabia-sunscreen-spf60',
         'Lightweight gel sunscreen with SPF 60 and PA+++.',
         'A gel-based sunscreen with SPF 60 PA+++ for oily and normal skin, with no white cast.',
         CAST(349.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'bath-body', 'Chandan Haldi Bathing Soap', 'chandan-haldi-soap',
         'Sandalwood and turmeric bathing bar for soft, clear skin.',
         'A natural Chandan Haldi soap that maintains moisture, removes odour and detoxifies the skin.',
         CAST(149.00 AS DECIMAL(12,2)), TRUE, FALSE
  UNION ALL SELECT 'bath-body', 'Papaya Bathing Soap', 'papaya-soap',
         'Papaya soap for smooth, bright and soft skin.',
         'A herbal papaya bathing bar with natural papaya extract for all skin types.',
         CAST(149.00 AS DECIMAL(12,2)), TRUE, FALSE
  UNION ALL SELECT 'bath-body', 'Neem Bathing Soap', 'neem-soap',
         'Antibacterial neem soap for clear, healthy skin.',
         'A neem bathing bar with antifungal and antibacterial properties for sensitive skin.',
         CAST(149.00 AS DECIMAL(12,2)), TRUE, FALSE
  UNION ALL SELECT 'hair-care', '9-in-1 Hair Therapy Oil', 'hair-therapy-oil',
         'Nourishing hair oil for stronger roots and hair growth.',
         'A non-greasy 9-in-1 hair therapy oil that strengthens roots, nourishes the scalp and reduces frizz.',
         CAST(349.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'fragrance', 'Dream Body Spray', 'dream-body-spray',
         'Long-lasting floral and fruity body spray.',
         'An enchanting body spray with floral and fruity notes for everyday freshness.',
         CAST(299.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'skin-care', 'Awesome Premium Fairness Cream', 'awesome-premium-fairness-cream',
         'Premium fairness cream for a natural, healthy glow.',
         'A premium fairness cream with natural extracts that deeply nourishes and brightens the skin.',
         CAST(399.00 AS DECIMAL(12,2)), TRUE, FALSE
  UNION ALL SELECT 'skin-care', 'Noorain Whitening Cream', 'noorain-whitening-cream',
         'Whitening cream that reduces dark spots and acne marks.',
         'A fast-absorbing whitening cream that helps fade dark spots, under-eye circles and sun damage.',
         CAST(349.00 AS DECIMAL(12,2)), TRUE, FALSE
  UNION ALL SELECT 'skin-care', 'Zainab Whitening Cream', 'zainab-whitening-cream',
         'Herbal whitening cream for a bright, healthy glow.',
         'A paraben-free whitening cream that brightens skin tone, reduces dark spots and deeply moisturises.',
         CAST(349.00 AS DECIMAL(12,2)), TRUE, FALSE
  UNION ALL SELECT 'bath-body', 'White Gold Butter Soap', 'white-gold-butter-soap',
         'Cold-processed handmade soap for bright, soft skin.',
         'A cold-processed handmade white gold butter soap that moisturises, tightens pores and firms the skin.',
         CAST(199.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'bath-body', 'Wild Neem Aloe Soap', 'wild-neem-aloe-soap',
         'Cold-processed neem and aloe soap for clear skin.',
         'A natural neem and aloe handmade soap that cleanses and refreshes the skin without parabens.',
         CAST(199.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'skin-care', 'Saundarya Fairness Cream', 'saundarya-fairness-cream',
         'Ayurvedic fairness cream with saffron and turmeric.',
         'A herbal fairness cream that glows, nourishes and smooths the skin with natural ingredients.',
         CAST(349.00 AS DECIMAL(12,2)), TRUE, FALSE
  UNION ALL SELECT 'skin-care', 'Flabia Night Cream', 'flabia-night-cream',
         'Overnight repair cream for brighter skin.',
         'A nourishing night cream with natural radiance complex for deep moisture and skin regeneration.',
         CAST(399.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'bath-body', 'Charcoal Bathing Soap', 'charcoal-soap',
         'Detoxifying charcoal soap for balanced, protected skin.',
         'An aroma charcoal bathing bar that balances, detoxifies and protects the skin.',
         CAST(179.00 AS DECIMAL(12,2)), TRUE, FALSE
  UNION ALL SELECT 'bath-body', 'AloLime+ Bathing Soap', 'alolime-soap',
         'Aloe, lime and basil soap for clear skin.',
         'A herbal aloe and lime bathing bar with tea tree oil and basil for antibacterial care.',
         CAST(179.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'bath-body', 'Oranje Bathing Soap', 'oranje-soap',
         'Orange bathing bar with extra moisture.',
         'A luxurious orange-scented bathing soap with natural orange extract for soft, moisturised skin.',
         CAST(179.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'hair-care', 'Noni Black Hair Magic Shampoo', 'noni-black-hair-shampoo',
         'Herbal shampoo for natural black, shiny hair.',
         'A noni-based herbal shampoo that reduces hair fall, prevents premature greying and adds natural shine.',
         CAST(399.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'hair-care', 'Alopecs Hair Oil', 'alopecs-hair-oil',
         'Ayurvedic hair oil for damage-free hair.',
         'A nourishing alopecs hair oil with natural herbs for healthy, strong and damage-free hair.',
         CAST(349.00 AS DECIMAL(12,2)), TRUE, TRUE
  UNION ALL SELECT 'bath-body', 'Papaya Bathing Soap (Aroma Sri Shine)', 'papaya-soap-aroma',
         'Papaya bath bar that makes skin smooth and soft.',
         'An Aroma Sri Shine papaya bathing soap with natural papaya extract for all skin types.',
         CAST(149.00 AS DECIMAL(12,2)), TRUE, FALSE
) x ON x.cat = c.slug;

INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_primary)
SELECT p.id, x.image_url, p.name, 0, TRUE
FROM products p
JOIN (
  SELECT 'anti-pimple-cream' AS slug, '/brand/products/anti-pimple-cream.jpg' AS image_url
  UNION ALL SELECT 'melasma-cream', '/brand/products/melasma-cream.jpg'
  UNION ALL SELECT 'awesome-fairness-cream', '/brand/products/awesome-fairness-cream.png'
  UNION ALL SELECT 'aloe-red-drink', '/brand/products/aloe-red-drink.jpg'
  UNION ALL SELECT 'wheatgrass-drinking-gel', '/brand/products/wheatgrass-drinking-gel.png'
  UNION ALL SELECT 'sea-buckthorn-juice', '/brand/products/sea-buckthorn-juice.png'
  UNION ALL SELECT 'diabo-care-juice', '/brand/products/diabo-care-juice.png'
  UNION ALL SELECT 'ubtan-face-wash', '/brand/products/ubtan-face-wash.png'
  UNION ALL SELECT 'flabia-sunscreen-spf60', '/brand/products/flabia-sunscreen-spf60.png'
  UNION ALL SELECT 'chandan-haldi-soap', '/brand/products/chandan-haldi-soap.jpg'
  UNION ALL SELECT 'papaya-soap', '/brand/products/papaya-soap.jpg'
  UNION ALL SELECT 'neem-soap', '/brand/products/neem-soap.jpg'
  UNION ALL SELECT 'hair-therapy-oil', '/brand/products/hair-therapy-oil.jpg'
  UNION ALL SELECT 'dream-body-spray', '/brand/products/dream-body-spray.jpg'
  UNION ALL SELECT 'awesome-premium-fairness-cream', '/brand/products/awesome-premium-fairness-cream.jpg'
  UNION ALL SELECT 'noorain-whitening-cream', '/brand/products/noorain-whitening-cream.jpg'
  UNION ALL SELECT 'zainab-whitening-cream', '/brand/products/zainab-whitening-cream.jpg'
  UNION ALL SELECT 'white-gold-butter-soap', '/brand/products/white-gold-butter-soap.jpg'
  UNION ALL SELECT 'wild-neem-aloe-soap', '/brand/products/wild-neem-aloe-soap.jpg'
  UNION ALL SELECT 'saundarya-fairness-cream', '/brand/products/saundarya-fairness-cream.jpg'
  UNION ALL SELECT 'flabia-night-cream', '/brand/products/flabia-night-cream.jpg'
  UNION ALL SELECT 'charcoal-soap', '/brand/products/charcoal-soap.jpg'
  UNION ALL SELECT 'alolime-soap', '/brand/products/alolime-soap.jpg'
  UNION ALL SELECT 'oranje-soap', '/brand/products/oranje-soap.jpg'
  UNION ALL SELECT 'noni-black-hair-shampoo', '/brand/products/noni-black-hair-shampoo.png'
  UNION ALL SELECT 'alopecs-hair-oil', '/brand/products/alopecs-hair-oil.png'
  UNION ALL SELECT 'papaya-soap-aroma', '/brand/products/papaya-soap-aroma.png'
) x ON x.slug = p.slug;

INSERT INTO product_variants (product_id, sku, name, price, compare_at_price, weight_grams, is_active)
SELECT p.id, x.sku, 'Standard', p.display_price, NULL, x.weight, TRUE
FROM products p
JOIN (
  SELECT 'anti-pimple-cream' AS slug, 'JE-ANTI-50' AS sku, 50 AS weight
  UNION ALL SELECT 'melasma-cream', 'JE-MEL-50', 50
  UNION ALL SELECT 'awesome-fairness-cream', 'JE-AWF-50', 50
  UNION ALL SELECT 'aloe-red-drink', 'JE-ALR-1000', 1000
  UNION ALL SELECT 'wheatgrass-drinking-gel', 'JE-WHG-500', 500
  UNION ALL SELECT 'sea-buckthorn-juice', 'JE-SBJ-500', 500
  UNION ALL SELECT 'diabo-care-juice', 'JE-DCJ-650', 650
  UNION ALL SELECT 'ubtan-face-wash', 'JE-UBT-100', 100
  UNION ALL SELECT 'flabia-sunscreen-spf60', 'JE-SUN-60', 60
  UNION ALL SELECT 'chandan-haldi-soap', 'JE-CHS-100', 100
  UNION ALL SELECT 'papaya-soap', 'JE-PAP-100', 100
  UNION ALL SELECT 'neem-soap', 'JE-NMS-100', 100
  UNION ALL SELECT 'hair-therapy-oil', 'JE-HTO-200', 200
  UNION ALL SELECT 'dream-body-spray', 'JE-DRM-100', 100
  UNION ALL SELECT 'awesome-premium-fairness-cream', 'JE-APF-50', 50
  UNION ALL SELECT 'noorain-whitening-cream', 'JE-NWR-50', 50
  UNION ALL SELECT 'zainab-whitening-cream', 'JE-ZWR-50', 50
  UNION ALL SELECT 'white-gold-butter-soap', 'JE-WGB-110', 110
  UNION ALL SELECT 'wild-neem-aloe-soap', 'JE-WNA-110', 110
  UNION ALL SELECT 'saundarya-fairness-cream', 'JE-SDF-50', 50
  UNION ALL SELECT 'flabia-night-cream', 'JE-FNC-50', 50
  UNION ALL SELECT 'charcoal-soap', 'JE-CHC-100', 100
  UNION ALL SELECT 'alolime-soap', 'JE-ALM-100', 100
  UNION ALL SELECT 'oranje-soap', 'JE-ORG-100', 100
  UNION ALL SELECT 'noni-black-hair-shampoo', 'JE-NBS-200', 200
  UNION ALL SELECT 'alopecs-hair-oil', 'JE-ALP-100', 100
  UNION ALL SELECT 'papaya-soap-aroma', 'JE-PPA-100', 100
) x ON x.slug = p.slug;

INSERT INTO inventory (variant_id, quantity_available, quantity_reserved, low_stock_threshold)
SELECT v.id, 25, 0, 5 FROM product_variants v
JOIN products p ON p.id = v.product_id
WHERE p.slug IN (
  'anti-pimple-cream','melasma-cream','awesome-fairness-cream','aloe-red-drink',
  'wheatgrass-drinking-gel','sea-buckthorn-juice','diabo-care-juice','ubtan-face-wash',
  'flabia-sunscreen-spf60','chandan-haldi-soap','papaya-soap','neem-soap','hair-therapy-oil',
  'dream-body-spray','awesome-premium-fairness-cream','noorain-whitening-cream',
  'zainab-whitening-cream','white-gold-butter-soap','wild-neem-aloe-soap',
  'saundarya-fairness-cream','flabia-night-cream','charcoal-soap','alolime-soap',
  'oranje-soap','noni-black-hair-shampoo','alopecs-hair-oil','papaya-soap-aroma');

-- Replace the original demo images with the matching real product photographs.
UPDATE product_images SET image_url = '/brand/products/aloe-red-drink.jpg'
WHERE product_id IN (SELECT id FROM products WHERE slug = 'ashwagandha-root-powder');
UPDATE product_images SET image_url = '/brand/products/neem-soap.jpg'
WHERE product_id IN (SELECT id FROM products WHERE slug = 'cold-pressed-neem-oil');
UPDATE product_images SET image_url = '/brand/products/wheatgrass-drinking-gel.png'
WHERE product_id IN (SELECT id FROM products WHERE slug = 'tulsi-herbal-tea');
UPDATE product_images SET image_url = '/brand/products/chandan-haldi-soap.jpg'
WHERE product_id IN (SELECT id FROM products WHERE slug = 'pure-turmeric-powder');
UPDATE product_images SET image_url = '/brand/products/wild-neem-aloe-soap.jpg'
WHERE product_id IN (SELECT id FROM products WHERE slug = 'aloe-vera-gel');
UPDATE product_images SET image_url = '/brand/products/sea-buckthorn-juice.png'
WHERE product_id IN (SELECT id FROM products WHERE slug = 'raw-forest-honey');
