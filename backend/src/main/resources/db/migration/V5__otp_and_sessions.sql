-- Phase 7: OTP authentication, refresh tokens and auth audit.
CREATE TABLE otp_verifications (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  purpose VARCHAR(20) NOT NULL,
  identifier VARCHAR(20) NOT NULL,
  full_name VARCHAR(120),
  email VARCHAR(190),
  otp_hash VARCHAR(255) NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  consumed_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_otp_lookup ON otp_verifications(identifier, purpose);
CREATE INDEX idx_otp_expiry ON otp_verifications(expires_at);

CREATE TABLE refresh_tokens (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  token_hash VARCHAR(255) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_refresh_user FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX idx_refresh_user ON refresh_tokens(user_id);

CREATE TABLE auth_audit_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  identifier VARCHAR(20),
  event VARCHAR(60) NOT NULL,
  success BOOLEAN NOT NULL DEFAULT FALSE,
  ip_address VARCHAR(45),
  user_agent VARCHAR(500),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_auth_audit_identifier ON auth_audit_logs(identifier, created_at);

CREATE UNIQUE INDEX uq_users_phone ON users(phone);

INSERT INTO roles (name, description) VALUES ('ROLE_SUPER_ADMIN', 'Super administrator of Jothi Enterprises');
