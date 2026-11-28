package com.jothienterprises.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        String provider,
        String providerOrderId,
        String providerPaymentId,
        String method,
        String status,
        BigDecimal amount,
        boolean signatureVerified,
        LocalDateTime paidAt) {
}
