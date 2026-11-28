package com.jothienterprises.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record ResendOtpRequest(
        String mobile,
        String email,
        String purpose) {
}
