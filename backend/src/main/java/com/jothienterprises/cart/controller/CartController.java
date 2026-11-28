package com.jothienterprises.cart.controller;

import com.jothienterprises.cart.dto.CartItemRequest;
import com.jothienterprises.cart.dto.CartResponse;
import com.jothienterprises.cart.service.CartService;
import com.jothienterprises.common.ApiResponse;
import com.jothienterprises.coupon.dto.CouponRequest;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Cart", description = "Shopping cart with server-side pricing")
@RestController
@RequestMapping("/api/v1/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public ApiResponse<CartResponse> get(Principal principal) {
        return ApiResponse.ok(cartService.getCart(principal.getName()));
    }

    @PostMapping("/items")
    public ResponseEntity<ApiResponse<CartResponse>> add(
            Principal principal, @Valid @RequestBody CartItemRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Added to cart", cartService.addItem(principal.getName(), request)));
    }

    @PutMapping("/items/{variantId}")
    public ApiResponse<CartResponse> update(
            Principal principal, @PathVariable Long variantId, @RequestParam int quantity) {
        return ApiResponse.ok("Cart updated", cartService.updateItem(principal.getName(), variantId, quantity));
    }

    @DeleteMapping("/items/{variantId}")
    public ApiResponse<CartResponse> remove(Principal principal, @PathVariable Long variantId) {
        return ApiResponse.ok("Removed from cart", cartService.removeItem(principal.getName(), variantId));
    }

    @DeleteMapping
    public ApiResponse<CartResponse> clear(Principal principal) {
        return ApiResponse.ok("Cart cleared", cartService.clear(principal.getName()));
    }

    @PostMapping("/coupon")
    public ApiResponse<CartResponse> applyCoupon(
            Principal principal, @Valid @RequestBody CouponRequest request) {
        return ApiResponse.ok("Coupon applied", cartService.applyCoupon(principal.getName(), request.code()));
    }

    @DeleteMapping("/coupon")
    public ApiResponse<CartResponse> removeCoupon(Principal principal) {
        return ApiResponse.ok("Coupon removed", cartService.removeCoupon(principal.getName()));
    }
}
