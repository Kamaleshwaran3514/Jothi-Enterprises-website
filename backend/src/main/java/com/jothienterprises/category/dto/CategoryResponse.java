package com.jothienterprises.category.dto;

public record CategoryResponse(
        Long id,
        String name,
        String slug,
        String description,
        String imageUrl,
        long productCount) {
}
