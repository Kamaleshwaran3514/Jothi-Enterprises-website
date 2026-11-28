package com.jothienterprises.payment.controller;

import com.jothienterprises.common.ApiResponse;
import com.jothienterprises.order.dto.OrderResponse;
import com.jothienterprises.payment.dto.PaymentVerificationRequest;
import com.jothienterprises.payment.service.PaymentService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Payments", description = "Razorpay verification and signed webhooks")
@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/verify")
    public ApiResponse<OrderResponse> verify(
            Principal principal, @Valid @RequestBody PaymentVerificationRequest request) {
        return ApiResponse.ok("Payment verified", paymentService.verifyClientPayment(principal.getName(), request));
    }

    /** Razorpay calls this endpoint. The raw body signature is verified before any state change. */
    @PostMapping("/webhook")
    public ApiResponse<Void> webhook(
            @RequestBody String payload,
            @RequestHeader(name = "X-Razorpay-Signature", required = false) String signature) {
        paymentService.handleWebhook(payload, signature == null ? "" : signature);
        return ApiResponse.ok("Webhook processed", null);
    }
}
