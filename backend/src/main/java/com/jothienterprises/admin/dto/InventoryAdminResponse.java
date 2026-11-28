package com.jothienterprises.admin.dto;

import java.math.BigDecimal;

public record InventoryAdminResponse(
        Long variantId,
        String sku,
        String productName,
        String variantName,
        BigDecimal price,
        int available,
        int reserved,
        int onHand,
        int lowStockThreshold,
        boolean lowStock) {
}
