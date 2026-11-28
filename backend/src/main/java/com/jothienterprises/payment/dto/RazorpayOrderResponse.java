package com.jothienterprises.payment.dto;

/** The public details the browser needs to open Razorpay Checkout. No secrets are returned. */
public record RazorpayOrderResponse(
        boolean enabled,
        String keyId,
        String orderId,
        String amount,
        String currency) {

    public static RazorpayOrderResponse disabled() {
        return new RazorpayOrderResponse(false, "", "", "", "INR");
    }
}
