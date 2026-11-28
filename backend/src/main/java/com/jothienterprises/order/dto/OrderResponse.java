package com.jothienterprises.order.dto;

import com.jothienterprises.payment.dto.PaymentResponse;
import com.jothienterprises.refund.dto.RefundResponse;
import com.jothienterprises.shipment.dto.ShipmentResponse;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        String orderNumber,
        String status,
        String paymentStatus,
        String paymentMethod,
        List<OrderItemResponse> items,
        BigDecimal subtotal,
        BigDecimal discount,
        BigDecimal deliveryCharge,
        BigDecimal tax,
        BigDecimal total,
        String addressSnapshot,
        PaymentResponse payment,
        ShipmentResponse shipment,
        List<RefundResponse> refunds,
        LocalDateTime createdAt) {
}
