package com.jothienterprises.order.dto;

import com.jothienterprises.address.dto.AddressResponse;
import com.jothienterprises.cart.dto.CartItemResponse;
import java.math.BigDecimal;
import java.util.List;

public record CheckoutSummaryResponse(
        List<CartItemResponse> items,
        AddressResponse address,
        BigDecimal subtotal,
        BigDecimal discount,
        BigDecimal deliveryCharge,
        BigDecimal tax,
        BigDecimal total,
        String couponCode,
        String paymentStage) {
}
