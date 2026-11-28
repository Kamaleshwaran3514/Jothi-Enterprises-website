package com.jothienterprises.product.dto;

import java.math.BigDecimal;
import java.util.List;

public record ProductDetailResponse(
        Long id,
        String slug,
        String name,
        String shortDescription,
        String description,
        String brand,
        BigDecimal price,
        BigDecimal compareAtPrice,
        String imageUrl,
        String categorySlug,
        String categoryName,
        double rating,
        long reviewCount,
        boolean inStock,
        boolean featured,
        boolean newArrival,
        List<ProductImageResponse> images,
        List<ProductVariantResponse> variants) {
}
