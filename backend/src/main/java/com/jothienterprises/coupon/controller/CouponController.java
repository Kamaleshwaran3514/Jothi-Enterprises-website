package com.jothienterprises.coupon.controller;

import com.jothienterprises.cart.service.CartService;
import com.jothienterprises.common.ApiResponse;
import com.jothienterprises.coupon.dto.CouponRequest;
import com.jothienterprises.coupon.dto.CouponResponse;
import com.jothienterprises.coupon.service.CouponService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Coupons", description = "Coupon validation using the signed-in customer's cart")
@RestController
@RequestMapping("/api/v1/coupons")
public class CouponController {

    private final CouponService couponService;
    private final CartService cartService;

    public CouponController(CouponService couponService, CartService cartService) {
        this.couponService = couponService;
        this.cartService = cartService;
    }

    /** The subtotal always comes from the server-side cart, never from the client. */
    @PostMapping("/validate")
    public ApiResponse<CouponResponse> validate(Principal principal, @Valid @RequestBody CouponRequest request) {
        return ApiResponse.ok(couponService.validate(request, cartService.getCart(principal.getName()).subtotal()));
    }
}
