package com.jothienterprises.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 120)
        String fullName,

        @Pattern(regexp = "^$|^[0-9]{10}$", message = "Enter a valid 10-digit Indian mobile number")
        String phone) {
}
