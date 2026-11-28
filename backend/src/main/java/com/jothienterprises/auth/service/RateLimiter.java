package com.jothienterprises.auth.service;

import com.jothienterprises.auth.config.AuthProperties;
import com.jothienterprises.exception.TooManyRequestsException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

/**
 * Suitable temporary in-memory store for per-instance rate limiting. A distributed deployment
 * should replace this with Redis; the interface stays the same.
 */
@Service
public class RateLimiter {

    private final AuthProperties properties;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public RateLimiter(AuthProperties properties) {
        this.properties = properties;
    }

    public void check(String key) {
        long now = Instant.now().getEpochSecond();
        Window window = windows.computeIfAbsent(key, ignored -> new Window(now, 0));
        synchronized (window) {
            if (now - window.startedAt >= properties.getRateLimitWindowSeconds()) {
                window.startedAt = now;
                window.count = 0;
            }
            if (window.count >= properties.getRateLimitPerWindow()) {
                throw new TooManyRequestsException("Too many attempts. Please try again later.");
            }
            window.count++;
        }
    }

    public void reset(String key) {
        windows.remove(key);
    }

    private static final class Window {
        private long startedAt;
        private int count;

        private Window(long startedAt, int count) {
            this.startedAt = startedAt;
            this.count = count;
        }
    }
}
