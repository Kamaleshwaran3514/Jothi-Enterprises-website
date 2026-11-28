-- Sample coupons for Jothi Enterprises. Codes are public by design; usage is bounded.
INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount,
                     max_discount, usage_limit, used_count, is_active)
VALUES ('WELCOME10', '10% off up to Rs 100 on orders above Rs 299', 'PERCENTAGE',
        CAST(10.00 AS DECIMAL(12,2)), CAST(299.00 AS DECIMAL(12,2)),
        CAST(100.00 AS DECIMAL(12,2)), 1000, 0, TRUE),
       ('HERBAL100', 'Flat Rs 100 off on orders above Rs 799', 'FIXED',
        CAST(100.00 AS DECIMAL(12,2)), CAST(799.00 AS DECIMAL(12,2)),
        NULL, 500, 0, TRUE);
