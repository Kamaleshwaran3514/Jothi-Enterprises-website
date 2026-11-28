package com.jothienterprises.auth.dto;

public record OtpSentResponse(
        String mobile,
        int expiresInSeconds,
        int resendAfterSeconds,
        String provider,
        boolean devMode,
        boolean emailSent) {
}
