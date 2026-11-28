package com.jothienterprises.address.dto;

public record AddressResponse(
        Long id,
        String label,
        String recipientName,
        String phone,
        String line1,
        String line2,
        String landmark,
        String city,
        String state,
        String postalCode,
        String country,
        boolean defaultAddress) {
}
