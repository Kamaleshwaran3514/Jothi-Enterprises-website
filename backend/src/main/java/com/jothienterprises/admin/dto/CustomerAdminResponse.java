package com.jothienterprises.admin.dto;

import java.time.LocalDateTime;
import java.util.List;

public record CustomerAdminResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        boolean enabled,
        boolean locked,
        List<String> roles,
        long orderCount,
        LocalDateTime createdAt) {
}
