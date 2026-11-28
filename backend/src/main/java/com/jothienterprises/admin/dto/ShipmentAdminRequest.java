package com.jothienterprises.admin.dto;

import jakarta.validation.constraints.NotBlank;

public record ShipmentAdminRequest(
        @NotBlank String carrier,
        @NotBlank String trackingNumber,
        String status) {
}
