package com.jothienterprises.admin.dto;

import java.util.List;

/** Safe admin account view — no password material or tokens. */
public record AdminAccountResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        List<String> roles,
        boolean enabled) {
}
