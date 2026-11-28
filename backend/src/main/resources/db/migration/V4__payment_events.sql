-- Idempotency ledger for Razorpay webhooks. Each provider event id is processed at most once.
CREATE TABLE razorpay_webhook_events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  event_id VARCHAR(120) NOT NULL UNIQUE,
  event_type VARCHAR(80) NOT NULL,
  payload TEXT,
  processed_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_webhook_events_created ON razorpay_webhook_events(created_at);
