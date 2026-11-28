package com.jothienterprises.security;

import com.jothienterprises.config.JwtProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collection;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;

/** Issues and validates signed JWT access tokens. */
@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(JwtProperties properties, Environment environment) {
        String secret = properties.getSecret();
        boolean localProfile = Arrays.asList(environment.getActiveProfiles()).contains("local")
                || Arrays.asList(environment.getDefaultProfiles()).contains("local");

        if (secret == null || secret.isBlank() || secret.length() < 32) {
            if (!localProfile) {
                throw new IllegalStateException(
                        "JWT_SECRET must be configured with at least 32 characters (see .env.example)");
            }
            // Ephemeral key for local development only. Never used in production.
            secret = UUID.randomUUID() + UUID.randomUUID().toString();
        }

        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = properties.getExpirationMs() > 0
                ? properties.getExpirationMs()
                : 86_400_000L;
    }

    public String generateToken(String subject, Collection<String> roles) {
        return generateToken(subject, roles, java.util.Map.of());
    }

    public String generateToken(String subject, Collection<String> roles,
                                java.util.Map<String, Object> extraClaims) {
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .subject(subject)
                .claims(extraClaims)
                .claim("roles", roles)
                .issuedAt(new Date(now))
                .expiration(new Date(now + expirationMs))
                .signWith(signingKey)
                .compact();
    }

    public String extractClaim(String token, String name) {
        Object value = parseClaims(token).get(name);
        return value == null ? null : value.toString();
    }

    public String extractSubject(String token) {
        return parseClaims(token).getSubject();
    }

    @SuppressWarnings("unchecked")
    public Collection<String> extractRoles(String token) {
        Object roles = parseClaims(token).get("roles");
        return roles instanceof Collection<?> collection
                ? (Collection<String>) collection
                : java.util.List.of();
    }

    public boolean isTokenValid(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
