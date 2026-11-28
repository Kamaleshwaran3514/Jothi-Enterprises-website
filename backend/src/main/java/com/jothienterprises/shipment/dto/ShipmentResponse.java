package com.jothienterprises.shipment.dto;

import java.time.LocalDateTime;

public record ShipmentResponse(
        String carrier,
        String trackingNumber,
        String status,
        LocalDateTime shippedAt,
        LocalDateTime deliveredAt) {
}
