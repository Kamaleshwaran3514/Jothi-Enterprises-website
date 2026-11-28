package com.jothienterprises.auth.repository;

import com.jothienterprises.auth.entity.AuthAuditLog;
import java.time.LocalDateTime;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuthAuditLogRepository extends JpaRepository<AuthAuditLog, Long> {

    long countByIdentifierAndEventAndSuccessAndCreatedAtAfter(
            String identifier, String event, boolean success, LocalDateTime since);

    long countByCreatedAtAfter(LocalDateTime since);
}
