package com.jothienterprises.coupon.dto;

import java.math.BigDecimal;

public record CouponResponse(
        String code,
        String description,
        BigDecimal subtotal,
        BigDecimal discount,
        BigDecimal deliveryCharge,
        BigDecimal tax,
        BigDecimal total,
        boolean applied) {
}
