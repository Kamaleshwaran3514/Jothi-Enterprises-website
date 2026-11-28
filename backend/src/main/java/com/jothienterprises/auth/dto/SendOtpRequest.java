package com.jothienterprises.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SendOtpRequest(
        @NotBlank(message = "Mobile number is required")
        @Pattern(regexp = "^[0-9+\\-\\s]{10,16}$", message = "Enter a valid Indian mobile number")
        String mobile,

        @Size(max = 120) String fullName,

        @Email @Size(max = 190) String email) {
}
