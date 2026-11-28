-- Jothi Enterprises — Cloudflare D1 schema (generated from verified H2 backup).
-- Money columns are TEXT to preserve exact decimal values; parse as paise in the Worker.
PRAGMA foreign_keys = OFF;

CREATE TABLE "flyway_schema_history" (
  "installed_rank" INTEGER NOT NULL,
  "version" TEXT,
  "description" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "script" TEXT NOT NULL,
  "checksum" INTEGER,
  "installed_by" TEXT NOT NULL,
  "installed_on" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "execution_time" INTEGER NOT NULL,
  "success" INTEGER NOT NULL
);

CREATE TABLE "roles" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL
);

CREATE TABLE "orders" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "order_number" TEXT NOT NULL,
  "user_id" INTEGER NOT NULL,
  "status" TEXT NOT NULL,
  "subtotal" TEXT NOT NULL,
  "discount" TEXT DEFAULT 0 NOT NULL,
  "delivery_charge" TEXT DEFAULT 0 NOT NULL,
  "tax" TEXT DEFAULT 0 NOT NULL,
  "total" TEXT NOT NULL,
  "coupon_code" TEXT,
  "address_snapshot" TEXT NOT NULL,
  "payment_status" TEXT DEFAULT 'PENDING' NOT NULL,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "payment_method" TEXT DEFAULT 'ONLINE' NOT NULL,
  "cancel_reason" TEXT,
  FOREIGN KEY ("user_id") REFERENCES "users" ("id")
);

CREATE TABLE "user_roles" (
  "user_id" INTEGER NOT NULL,
  "role_id" INTEGER NOT NULL,
  PRIMARY KEY ("user_id", "role_id"),
  FOREIGN KEY ("role_id") REFERENCES "roles" ("id"),
  FOREIGN KEY ("user_id") REFERENCES "users" ("id")
);

CREATE TABLE "addresses" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL,
  "label" TEXT,
  "recipient_name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "line1" TEXT NOT NULL,
  "line2" TEXT,
  "landmark" TEXT,
  "city" TEXT NOT NULL,
  "state" TEXT NOT NULL,
  "postal_code" TEXT NOT NULL,
  "country" TEXT DEFAULT 'IN' NOT NULL,
  "is_default" INTEGER DEFAULT 0 NOT NULL,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users" ("id")
);

CREATE TABLE "categories" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "parent_id" INTEGER,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "image_url" TEXT,
  "is_active" INTEGER DEFAULT 1 NOT NULL,
  "sort_order" INTEGER DEFAULT 0 NOT NULL,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("parent_id") REFERENCES "categories" ("id")
);

CREATE TABLE "razorpay_webhook_events" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "event_id" TEXT NOT NULL,
  "event_type" TEXT NOT NULL,
  "payload" TEXT,
  "processed_at" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL
);

CREATE TABLE "otp_verifications" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "purpose" TEXT NOT NULL,
  "identifier" TEXT NOT NULL,
  "full_name" TEXT,
  "email" TEXT,
  "otp_hash" TEXT NOT NULL,
  "attempts" INTEGER DEFAULT 0 NOT NULL,
  "expires_at" TEXT NOT NULL,
  "consumed_at" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL
);

CREATE TABLE "product_images" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "product_id" INTEGER NOT NULL,
  "image_url" TEXT NOT NULL,
  "alt_text" TEXT,
  "sort_order" INTEGER DEFAULT 0 NOT NULL,
  "is_primary" INTEGER DEFAULT 0 NOT NULL,
  FOREIGN KEY ("product_id") REFERENCES "products" ("id")
);

CREATE TABLE "product_variants" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "product_id" INTEGER NOT NULL,
  "sku" TEXT NOT NULL,
  "name" TEXT,
  "price" TEXT NOT NULL,
  "compare_at_price" TEXT,
  "weight_grams" INTEGER,
  "is_active" INTEGER DEFAULT 1 NOT NULL,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("product_id") REFERENCES "products" ("id")
);

CREATE TABLE "inventory" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "variant_id" INTEGER NOT NULL,
  "quantity_available" INTEGER DEFAULT 0 NOT NULL,
  "quantity_reserved" INTEGER DEFAULT 0 NOT NULL,
  "low_stock_threshold" INTEGER DEFAULT 10 NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("variant_id") REFERENCES "product_variants" ("id")
);

CREATE TABLE "inventory_transactions" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "variant_id" INTEGER NOT NULL,
  "change_type" TEXT NOT NULL,
  "quantity_change" INTEGER NOT NULL,
  "quantity_after" INTEGER NOT NULL,
  "reference_type" TEXT,
  "reference_id" INTEGER,
  "notes" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("variant_id") REFERENCES "product_variants" ("id")
);

CREATE TABLE "carts" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL,
  "coupon_code" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users" ("id")
);

CREATE TABLE "cart_items" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "cart_id" INTEGER NOT NULL,
  "variant_id" INTEGER NOT NULL,
  "quantity" INTEGER NOT NULL,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("variant_id") REFERENCES "product_variants" ("id"),
  FOREIGN KEY ("cart_id") REFERENCES "carts" ("id")
);

CREATE TABLE "wishlists" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL,
  "product_id" INTEGER NOT NULL,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users" ("id"),
  FOREIGN KEY ("product_id") REFERENCES "products" ("id")
);

CREATE TABLE "coupons" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "code" TEXT NOT NULL,
  "description" TEXT,
  "discount_type" TEXT NOT NULL,
  "discount_value" TEXT NOT NULL,
  "min_order_amount" TEXT DEFAULT 0 NOT NULL,
  "max_discount" TEXT,
  "usage_limit" INTEGER,
  "used_count" INTEGER DEFAULT 0 NOT NULL,
  "starts_at" TEXT,
  "expires_at" TEXT,
  "is_active" INTEGER DEFAULT 1 NOT NULL,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL
);

CREATE TABLE "order_items" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "order_id" INTEGER NOT NULL,
  "variant_id" INTEGER,
  "product_name" TEXT NOT NULL,
  "variant_name" TEXT,
  "sku" TEXT NOT NULL,
  "image_url" TEXT,
  "unit_price" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "line_total" TEXT NOT NULL,
  FOREIGN KEY ("order_id") REFERENCES "orders" ("id")
);

CREATE TABLE "payments" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "order_id" INTEGER NOT NULL,
  "provider" TEXT DEFAULT 'RAZORPAY' NOT NULL,
  "provider_order_id" TEXT,
  "provider_payment_id" TEXT,
  "payment_method" TEXT,
  "amount" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "signature_verified" INTEGER DEFAULT 0 NOT NULL,
  "raw_payload" TEXT,
  "paid_at" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("order_id") REFERENCES "orders" ("id")
);

CREATE TABLE "shipments" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "order_id" INTEGER NOT NULL,
  "carrier" TEXT,
  "tracking_number" TEXT,
  "status" TEXT NOT NULL,
  "shipped_at" TEXT,
  "delivered_at" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("order_id") REFERENCES "orders" ("id")
);

CREATE TABLE "reviews" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "product_id" INTEGER NOT NULL,
  "user_id" INTEGER NOT NULL,
  "rating" INTEGER NOT NULL,
  "title" TEXT,
  "comment" TEXT,
  "is_approved" INTEGER DEFAULT 0 NOT NULL,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("product_id") REFERENCES "products" ("id"),
  FOREIGN KEY ("user_id") REFERENCES "users" ("id")
);

CREATE TABLE "refunds" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "order_id" INTEGER NOT NULL,
  "payment_id" INTEGER,
  "amount" TEXT NOT NULL,
  "reason" TEXT,
  "status" TEXT NOT NULL,
  "provider_refund_id" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("order_id") REFERENCES "orders" ("id"),
  FOREIGN KEY ("payment_id") REFERENCES "payments" ("id")
);

CREATE TABLE "notifications" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER,
  "title" TEXT NOT NULL,
  "body" TEXT,
  "type" TEXT,
  "channel" TEXT,
  "is_read" INTEGER DEFAULT 0 NOT NULL,
  "related_entity_type" TEXT,
  "related_entity_id" INTEGER,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users" ("id")
);

CREATE TABLE "audit_logs" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "actor_id" INTEGER,
  "actor_type" TEXT,
  "action" TEXT NOT NULL,
  "entity_type" TEXT,
  "entity_id" INTEGER,
  "changes" TEXT,
  "ip_address" TEXT,
  "user_agent" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL
);

CREATE TABLE "products" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "category_id" INTEGER,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "short_description" TEXT,
  "description" TEXT,
  "brand" TEXT,
  "is_active" INTEGER DEFAULT 1 NOT NULL,
  "is_featured" INTEGER DEFAULT 0 NOT NULL,
  "is_new_arrival" INTEGER DEFAULT 0 NOT NULL,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "display_price" TEXT DEFAULT 0 NOT NULL,
  FOREIGN KEY ("category_id") REFERENCES "categories" ("id")
);

CREATE TABLE "refresh_tokens" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL,
  "token_hash" TEXT NOT NULL,
  "expires_at" TEXT NOT NULL,
  "revoked_at" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users" ("id")
);

CREATE TABLE "auth_audit_logs" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "identifier" TEXT,
  "event" TEXT NOT NULL,
  "success" INTEGER DEFAULT 0 NOT NULL,
  "ip_address" TEXT,
  "user_agent" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL
);

CREATE TABLE "totp_enrollments" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL,
  "secret_cipher" TEXT NOT NULL,
  "confirmed_at" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users" ("id")
);

CREATE TABLE "magic_links" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" INTEGER NOT NULL,
  "token_hash" TEXT NOT NULL,
  "expires_at" TEXT NOT NULL,
  "consumed_at" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  FOREIGN KEY ("user_id") REFERENCES "users" ("id")
);

CREATE TABLE "users" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "full_name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT,
  "password_hash" TEXT NOT NULL,
  "is_enabled" INTEGER DEFAULT 1 NOT NULL,
  "is_locked" INTEGER DEFAULT 0 NOT NULL,
  "email_verified_at" TEXT,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "updated_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "firebase_uid" TEXT,
  "avatar_url" TEXT
);

CREATE TABLE "admin_notifications" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "type" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "created_at" TEXT DEFAULT (strftime('%Y-%m-%d %H:%M:%f','now')) NOT NULL,
  "read_at" TEXT
);
CREATE INDEX "flyway_schema_history_s_idx" ON "flyway_schema_history" ("success");
CREATE INDEX "idx_orders_user" ON "orders" ("user_id");
CREATE INDEX "idx_orders_status" ON "orders" ("status");
CREATE INDEX "idx_addresses_user" ON "addresses" ("user_id");
CREATE INDEX "idx_webhook_events_created" ON "razorpay_webhook_events" ("created_at");
CREATE INDEX "idx_otp_lookup" ON "otp_verifications" ("identifier", "purpose");
CREATE INDEX "idx_otp_expiry" ON "otp_verifications" ("expires_at");
CREATE INDEX "idx_product_images_product" ON "product_images" ("product_id");
CREATE INDEX "idx_variants_product" ON "product_variants" ("product_id");
CREATE INDEX "idx_inv_tx_variant" ON "inventory_transactions" ("variant_id");
CREATE INDEX "idx_order_items_order" ON "order_items" ("order_id");
CREATE INDEX "idx_shipments_order" ON "shipments" ("order_id");
CREATE INDEX "idx_notifications_user" ON "notifications" ("user_id");
CREATE INDEX "idx_audit_created" ON "audit_logs" ("created_at");
CREATE INDEX "idx_products_category" ON "products" ("category_id");
CREATE INDEX "idx_products_flags" ON "products" ("is_active", "is_featured", "is_new_arrival");
CREATE INDEX "idx_refresh_user" ON "refresh_tokens" ("user_id");
CREATE INDEX "idx_auth_audit_identifier" ON "auth_audit_logs" ("identifier", "created_at");
CREATE INDEX "idx_totp_user" ON "totp_enrollments" ("user_id");
CREATE INDEX "idx_magic_user" ON "magic_links" ("user_id");
CREATE INDEX "idx_users_firebase_uid" ON "users" ("firebase_uid");
PRAGMA foreign_keys = ON;
