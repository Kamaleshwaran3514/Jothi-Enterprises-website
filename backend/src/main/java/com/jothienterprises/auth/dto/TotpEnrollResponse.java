package com.jothienterprises.auth.dto;

public record TotpEnrollResponse(
        String email,
        String secret,
        String otpauthUri,
        String message) {
}
