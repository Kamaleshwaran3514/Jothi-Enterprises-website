package com.jothienterprises.payment.dto;

import jakarta.validation.constraints.NotBlank;

public record PaymentVerificationRequest(
        @NotBlank(message = "Razorpay order id is required") String razorpayOrderId,
        @NotBlank(message = "Razorpay payment id is required") String razorpayPaymentId,
        @NotBlank(message = "Razorpay signature is required") String razorpaySignature) {
}
