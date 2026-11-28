package com.jothienterprises.auth.dto;

public record MagicLinkSentResponse(String email, int expiresInSeconds) {
}
