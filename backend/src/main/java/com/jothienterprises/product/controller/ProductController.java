package com.jothienterprises.product.controller;

import com.jothienterprises.common.ApiResponse;
import com.jothienterprises.common.PageResponse;
import com.jothienterprises.product.dto.ProductDetailResponse;
import com.jothienterprises.product.dto.ProductSummaryResponse;
import com.jothienterprises.product.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Products", description = "Jothi Enterprises catalogue, search and filters")
@RestController
@RequestMapping("/api/v1/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @Operation(summary = "Search products with category, price, sorting and pagination")
    @GetMapping
    public ApiResponse<PageResponse<ProductSummaryResponse>> search(
            @RequestParam(name = "category", required = false) String categorySlug,
            @RequestParam(name = "q", required = false) String search,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(name = "sort", defaultValue = "newest") String sortBy) {
        return ApiResponse.ok(productService.search(
                categorySlug, search, minPrice, maxPrice, page, size, sortBy));
    }

    @Operation(summary = "Featured products")
    @GetMapping("/featured")
    public ApiResponse<List<ProductSummaryResponse>> featured() {
        return ApiResponse.ok(productService.getFeatured());
    }

    @Operation(summary = "Best-selling products")
    @GetMapping("/best-sellers")
    public ApiResponse<List<ProductSummaryResponse>> bestSellers() {
        return ApiResponse.ok(productService.getBestSellers());
    }

    @Operation(summary = "New arrivals")
    @GetMapping("/new-arrivals")
    public ApiResponse<List<ProductSummaryResponse>> newArrivals() {
        return ApiResponse.ok(productService.getNewArrivals());
    }

    @Operation(summary = "Product detail by slug")
    @GetMapping("/{slug}")
    public ApiResponse<ProductDetailResponse> detail(@PathVariable String slug) {
        return ApiResponse.ok(productService.getBySlug(slug));
    }
}
