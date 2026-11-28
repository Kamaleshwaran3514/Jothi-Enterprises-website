package com.jothienterprises.admin.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Operator request to provision another administrator. Never public; super admin only. */
public record CreateAdminRequest(
        @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
        @NotBlank(message = "Email is required") @Email @Size(max = 190) String email,
        @NotBlank(message = "Mobile number is required")
        @Pattern(regexp = "^[0-9+\\-\\s]{10,16}$", message = "Enter a valid Indian mobile number")
        String mobile,
        boolean superAdmin) {
}
