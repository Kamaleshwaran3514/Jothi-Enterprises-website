package com.jothienterprises.address.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AddressRequest(
        @Size(max = 40) String label,

        @NotBlank(message = "Recipient name is required")
        @Size(max = 120)
        String recipientName,

        @NotBlank(message = "Phone is required")
        @Pattern(regexp = "^[0-9]{10}$", message = "Enter a valid 10-digit Indian mobile number")
        String phone,

        @NotBlank(message = "Address line 1 is required")
        @Size(max = 255)
        String line1,

        @Size(max = 255) String line2,
        @Size(max = 120) String landmark,

        @NotBlank(message = "City is required")
        @Size(max = 100)
        String city,

        @NotBlank(message = "State is required")
        @Size(max = 100)
        String state,

        @NotBlank(message = "PIN code is required")
        @Pattern(regexp = "^[0-9]{6}$", message = "Enter a valid 6-digit PIN code")
        String postalCode,

        @Size(min = 2, max = 2) String country,

        boolean defaultAddress) {
}
