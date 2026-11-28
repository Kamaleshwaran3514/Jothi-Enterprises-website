package com.jothienterprises.auth.dto;

import java.util.List;

public record AuthResponse(
        String token,
        String tokenType,
        long expiresInMs,
        String email,
        String fullName,
        String mobile,
        List<String> roles,
        String refreshToken,
        boolean devMode) {
}
