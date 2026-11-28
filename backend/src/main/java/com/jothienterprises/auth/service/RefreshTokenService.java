package com.jothienterprises.auth.service;

import com.jothienterprises.auth.config.AuthProperties;
import com.jothienterprises.auth.entity.RefreshToken;
import com.jothienterprises.auth.repository.RefreshTokenRepository;
import com.jothienterprises.exception.UnauthorizedException;
import com.jothienterprises.user.entity.User;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RefreshTokenService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshTokenRepository repository;
    private final AuthProperties properties;

    public RefreshTokenService(RefreshTokenRepository repository, AuthProperties properties) {
        this.repository = repository;
        this.properties = properties;
    }

    @Transactional
    public String issue(User user) {
        byte[] bytes = new byte[48];
        RANDOM.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String hash = hash(raw);
        repository.save(new RefreshToken(
                user, hash, LocalDateTime.now(ZoneOffset.UTC).plusDays(properties.getRefreshTokenDays())));
        return raw;
    }

    /** Rotates a refresh token: the old one is revoked and a new one issued atomically. */
    @Transactional
    public User rotate(String rawToken) {
        RefreshToken token = repository.findByTokenHash(hash(rawToken))
                .orElseThrow(() -> new UnauthorizedException("Invalid refresh token"));
        if (!token.isValid()) {
            throw new UnauthorizedException("Refresh token has expired or was revoked");
        }
        token.revoke();
        repository.save(token);
        return token.getUser();
    }

    @Transactional
    public void revoke(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return;
        }
        repository.findByTokenHash(hash(rawToken)).ifPresent(token -> {
            token.revoke();
            repository.save(token);
        });
    }

    @Transactional
    public void revokeAllForUser(Long userId) {
        repository.deleteAllByUserId(userId);
    }

    private String hash(String raw) {
        try {
            java.security.MessageDigest digest = java.security.MessageDigest.getInstance("SHA-256");
            byte[] value = digest.digest(raw.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(value);
        } catch (java.security.NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
