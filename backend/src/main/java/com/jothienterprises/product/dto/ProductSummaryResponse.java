package com.jothienterprises.product.dto;

import java.math.BigDecimal;

public record ProductSummaryResponse(
        Long id,
        String slug,
        String name,
        String shortDescription,
        BigDecimal price,
        BigDecimal compareAtPrice,
        String imageUrl,
        String categorySlug,
        String categoryName,
        double rating,
        long reviewCount,
        boolean inStock,
        boolean featured,
        boolean newArrival) {
}
