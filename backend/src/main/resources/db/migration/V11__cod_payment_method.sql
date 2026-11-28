-- Cash on Delivery support. Existing orders default to online payment.
ALTER TABLE orders ADD COLUMN payment_method VARCHAR(20) NOT NULL DEFAULT 'ONLINE';
