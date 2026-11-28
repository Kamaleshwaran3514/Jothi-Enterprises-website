-- Replace the demo category artwork with real product photographs.
UPDATE categories SET image_url = '/brand/products/wheatgrass-drinking-gel.png' WHERE slug = 'powders';
UPDATE categories SET image_url = '/brand/products/alopecs-hair-oil.png' WHERE slug = 'oils';
UPDATE categories SET image_url = '/brand/products/aloe-red-drink.jpg' WHERE slug = 'teas';
UPDATE categories SET image_url = '/brand/products/anti-pimple-cream.jpg' WHERE slug = 'skin-care';
UPDATE categories SET image_url = '/brand/products/sea-buckthorn-juice.png' WHERE slug = 'wellness';
