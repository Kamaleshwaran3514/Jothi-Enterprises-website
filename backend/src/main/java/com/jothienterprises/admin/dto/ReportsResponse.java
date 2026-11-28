package com.jothienterprises.admin.dto;

import java.math.BigDecimal;
import java.util.List;

public record ReportsResponse(
        BigDecimal revenue,
        long totalOrders,
        long paidOrders,
        long pendingOrders,
        long codOrders,
        long cancelledOrders,
        long totalCustomers,
        long lowStockItems,
        List<TopProduct> topProducts) {

    public record TopProduct(String name, String sku, long unitsSold, BigDecimal revenue) { }
}
