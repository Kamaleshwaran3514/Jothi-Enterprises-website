-- Firebase Authentication linking. Existing accounts are unaffected.
ALTER TABLE users ADD COLUMN firebase_uid VARCHAR(128) UNIQUE;
CREATE INDEX idx_users_firebase_uid ON users(firebase_uid);
