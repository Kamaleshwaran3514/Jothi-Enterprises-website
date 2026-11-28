package com.jothienterprises.admin.dto;

import com.jothienterprises.order.dto.OrderSummaryResponse;
import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
        long totalOrders,
        BigDecimal totalRevenue,
        long totalCustomers,
        long totalProducts,
        long lowStockItems,
        long pendingPayments,
        List<OrderSummaryResponse> recentOrders) {
}
