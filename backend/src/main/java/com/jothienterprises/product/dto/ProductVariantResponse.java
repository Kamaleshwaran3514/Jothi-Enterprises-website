package com.jothienterprises.product.dto;

import java.math.BigDecimal;

public record ProductVariantResponse(
        Long id,
        String sku,
        String name,
        BigDecimal price,
        BigDecimal compareAtPrice,
        int availableQuantity) {
}
