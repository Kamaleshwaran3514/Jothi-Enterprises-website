package com.jothienterprises.wishlist.controller;

import com.jothienterprises.common.ApiResponse;
import com.jothienterprises.wishlist.dto.WishlistItemResponse;
import com.jothienterprises.wishlist.service.WishlistService;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Wishlist", description = "Saved products for the signed-in customer")
@RestController
@RequestMapping("/api/v1/wishlist")
public class WishlistController {

    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    @GetMapping
    public ApiResponse<List<WishlistItemResponse>> list(Principal principal) {
        return ApiResponse.ok(wishlistService.list(principal.getName()));
    }

    @PostMapping("/{productId}")
    public ApiResponse<List<WishlistItemResponse>> add(Principal principal, @PathVariable Long productId) {
        return ApiResponse.ok("Saved to wishlist", wishlistService.add(principal.getName(), productId));
    }

    @DeleteMapping("/{productId}")
    public ApiResponse<List<WishlistItemResponse>> remove(Principal principal, @PathVariable Long productId) {
        return ApiResponse.ok("Removed from wishlist", wishlistService.remove(principal.getName(), productId));
    }
}
