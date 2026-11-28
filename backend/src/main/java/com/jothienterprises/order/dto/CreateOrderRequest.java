package com.jothienterprises.order.dto;

import jakarta.validation.constraints.NotNull;

public record CreateOrderRequest(
        @NotNull(message = "Select a delivery address")
        Long addressId,
        String couponCode,
        String paymentMethod) {

    public boolean isCashOnDelivery() {
        return "COD".equalsIgnoreCase(paymentMethod == null ? "" : paymentMethod.trim());
    }
}
