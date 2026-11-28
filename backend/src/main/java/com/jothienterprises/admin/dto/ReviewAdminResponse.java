package com.jothienterprises.admin.dto;

import java.time.LocalDateTime;

public record ReviewAdminResponse(
        Long id,
        String productName,
        String userEmail,
        int rating,
        String title,
        String comment,
        boolean approved,
        LocalDateTime createdAt) {
}
