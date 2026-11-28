package com.jothienterprises.admin.dto;

import java.math.BigDecimal;

public record ProductAdminResponse(
        Long id,
        Long variantId,
        String name,
        String slug,
        BigDecimal price,
        String categoryName,
        String imageUrl,
        boolean active,
        boolean featured,
        boolean newArrival,
        int stock) {
}
