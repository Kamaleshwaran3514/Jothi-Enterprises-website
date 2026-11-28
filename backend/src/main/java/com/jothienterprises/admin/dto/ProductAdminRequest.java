package com.jothienterprises.admin.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record ProductAdminRequest(
        @NotBlank String name,
        @NotBlank String slug,
        Long categoryId,
        String shortDescription,
        String description,
        String brand,
        @NotNull @DecimalMin("0.01") BigDecimal price,
        BigDecimal compareAtPrice,
        String imageUrl,
        boolean featured,
        boolean newArrival,
        boolean active) {
}
