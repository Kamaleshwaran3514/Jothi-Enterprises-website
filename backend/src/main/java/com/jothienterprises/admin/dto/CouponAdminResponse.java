package com.jothienterprises.admin.dto;

import java.math.BigDecimal;

public record CouponAdminResponse(
        Long id,
        String code,
        String description,
        String discountType,
        BigDecimal discountValue,
        BigDecimal minOrderAmount,
        BigDecimal maxDiscount,
        Integer usageLimit,
        int usedCount,
        boolean active) {
}
