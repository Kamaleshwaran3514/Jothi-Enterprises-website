package com.jothienterprises.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** JWT settings bound from application.yml / environment variables. */
@ConfigurationProperties(prefix = "jwt")
public class JwtProperties {

    /** HMAC secret, minimum 32 characters. */
    private String secret = "";

    /** Access token lifetime in milliseconds. */
    private long expirationMs = 86_400_000L;

    public String getSecret() {
        return secret;
    }

    public void setSecret(String secret) {
        this.secret = secret;
    }

    public long getExpirationMs() {
        return expirationMs;
    }

    public void setExpirationMs(long expirationMs) {
        this.expirationMs = expirationMs;
    }
}
