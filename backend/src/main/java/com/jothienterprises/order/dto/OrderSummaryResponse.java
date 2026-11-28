package com.jothienterprises.order.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record OrderSummaryResponse(
        String orderNumber,
        String status,
        String paymentStatus,
        BigDecimal total,
        int itemCount,
        LocalDateTime createdAt) {
}
