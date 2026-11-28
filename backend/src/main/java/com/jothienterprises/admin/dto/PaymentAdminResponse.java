package com.jothienterprises.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentAdminResponse(
        Long id,
        String orderNumber,
        String provider,
        String method,
        String status,
        BigDecimal amount,
        String providerOrderId,
        String providerPaymentId,
        boolean signatureVerified,
        LocalDateTime paidAt,
        LocalDateTime createdAt) {
}
