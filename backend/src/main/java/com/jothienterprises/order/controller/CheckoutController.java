package com.jothienterprises.order.controller;

import com.jothienterprises.common.ApiResponse;
import com.jothienterprises.order.dto.CheckoutSummaryResponse;
import com.jothienterprises.order.service.CheckoutService;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Checkout", description = "Server-side checkout summary (order placement arrives in Phase 4)")
@RestController
@RequestMapping("/api/v1/checkout")
public class CheckoutController {

    private final CheckoutService checkoutService;

    public CheckoutController(CheckoutService checkoutService) {
        this.checkoutService = checkoutService;
    }

    @GetMapping("/summary")
    public ApiResponse<CheckoutSummaryResponse> summary(
            Principal principal, @RequestParam(name = "addressId", required = false) Long addressId) {
        return ApiResponse.ok(checkoutService.summary(principal.getName(), addressId));
    }
}
