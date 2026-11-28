package com.jothienterprises.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record TotpEnrollRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotBlank @Email String email,
        @Pattern(regexp = "^[0-9]{10}$") String mobile) {
}
