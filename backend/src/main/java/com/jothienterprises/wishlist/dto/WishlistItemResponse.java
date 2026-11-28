package com.jothienterprises.wishlist.dto;

import java.math.BigDecimal;

public record WishlistItemResponse(
        Long productId,
        String slug,
        String name,
        String shortDescription,
        String imageUrl,
        BigDecimal price,
        String categoryName,
        boolean inStock) {
}
