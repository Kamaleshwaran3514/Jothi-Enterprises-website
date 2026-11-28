package com.jothienterprises.order.dto;

import com.jothienterprises.payment.dto.RazorpayOrderResponse;

public record CreateOrderResponse(OrderResponse order, RazorpayOrderResponse payment) {
}
