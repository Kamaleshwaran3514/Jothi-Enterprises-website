-- Free authentication options: TOTP authenticator apps and email magic links.
CREATE TABLE totp_enrollments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  secret_cipher TEXT NOT NULL,
  confirmed_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_totp_user FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX idx_totp_user ON totp_enrollments(user_id);

CREATE TABLE magic_links (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  token_hash VARCHAR(255) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  consumed_at DATETIME,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_magic_user FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX idx_magic_user ON magic_links(user_id);
