package com.jothienterprises.cart.dto;

import java.math.BigDecimal;
import java.util.List;

public record CartResponse(
        List<CartItemResponse> items,
        int itemCount,
        BigDecimal subtotal,
        String couponCode,
        BigDecimal discount,
        BigDecimal deliveryCharge,
        BigDecimal tax,
        BigDecimal total) {
}
