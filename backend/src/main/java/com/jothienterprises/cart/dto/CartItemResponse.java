package com.jothienterprises.cart.dto;

import java.math.BigDecimal;

public record CartItemResponse(
        Long variantId,
        String productSlug,
        String productName,
        String variantName,
        String sku,
        String imageUrl,
        BigDecimal unitPrice,
        int quantity,
        BigDecimal lineTotal,
        int availableQuantity) {
}
