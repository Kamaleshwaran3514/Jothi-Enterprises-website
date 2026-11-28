package com.jothienterprises.refund.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record RefundResponse(
        Long id,
        BigDecimal amount,
        String reason,
        String status,
        String providerRefundId,
        LocalDateTime createdAt) {
}
