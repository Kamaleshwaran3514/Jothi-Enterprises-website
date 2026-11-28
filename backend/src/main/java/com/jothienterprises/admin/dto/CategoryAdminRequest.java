package com.jothienterprises.admin.dto;

import jakarta.validation.constraints.NotBlank;

public record CategoryAdminRequest(
        @NotBlank String name,
        @NotBlank String slug,
        String description,
        String imageUrl,
        int sortOrder,
        boolean active) {
}
