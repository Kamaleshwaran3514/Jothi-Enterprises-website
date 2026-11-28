package com.jothienterprises.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record RefundAdminResponse(
        Long id,
        String orderNumber,
        BigDecimal amount,
        String reason,
        String status,
        String providerRefundId,
        LocalDateTime createdAt) {
}
