package com.jothienterprises.order.dto;

import java.math.BigDecimal;

public record OrderItemResponse(
        String productName,
        String variantName,
        String sku,
        String imageUrl,
        BigDecimal unitPrice,
        int quantity,
        BigDecimal lineTotal) {
}
