package com.jothienterprises.auth.service;

import com.jothienterprises.auth.config.AuthProperties;
import com.jothienterprises.auth.entity.AuthAuditLog;
import com.jothienterprises.auth.repository.AuthAuditLogRepository;
import com.jothienterprises.exception.TooManyRequestsException;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthAuditService {

    private final AuthAuditLogRepository repository;
    private final AuthProperties properties;

    public AuthAuditService(AuthAuditLogRepository repository, AuthProperties properties) {
        this.repository = repository;
        this.properties = properties;
    }

    @Transactional
    public void record(String identifier, String event, boolean success, String ip, String userAgent) {
        LocalDateTime since = LocalDateTime.now(ZoneOffset.UTC)
                .minusSeconds(properties.getRateLimitWindowSeconds());
        if (!success && repository.countByIdentifierAndEventAndSuccessAndCreatedAtAfter(
                identifier, event, false, since) >= properties.getRateLimitPerWindow()) {
            throw new TooManyRequestsException("Too many failed authentication attempts. Please try again later.");
        }
        repository.save(new AuthAuditLog(identifier, event, success, ip, userAgent));
    }
}
