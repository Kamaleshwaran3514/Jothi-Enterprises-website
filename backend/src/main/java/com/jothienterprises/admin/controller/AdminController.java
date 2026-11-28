package com.jothienterprises.admin.controller;

import com.jothienterprises.admin.dto.AdminAccountResponse;
import com.jothienterprises.admin.dto.CategoryAdminRequest;
import com.jothienterprises.admin.dto.CreateAdminRequest;
import com.jothienterprises.admin.dto.CouponAdminRequest;
import com.jothienterprises.admin.dto.CouponAdminResponse;
import com.jothienterprises.admin.dto.DashboardResponse;
import com.jothienterprises.admin.dto.OrderStatusRequest;
import com.jothienterprises.admin.dto.ProductAdminRequest;
import com.jothienterprises.admin.dto.ProductAdminResponse;
import com.jothienterprises.admin.dto.RefundProcessRequest;
import com.jothienterprises.admin.dto.ShipmentAdminRequest;
import com.jothienterprises.admin.service.AdminService;
import com.jothienterprises.category.dto.CategoryResponse;
import com.jothienterprises.common.ApiResponse;
import com.jothienterprises.common.PageResponse;
import com.jothienterprises.order.dto.OrderResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Admin", description = "Jothi Enterprises administration — ROLE_ADMIN only")
@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    public ApiResponse<DashboardResponse> dashboard() {
        return ApiResponse.ok(adminService.dashboard());
    }

    // Administrator accounts — restricted to an existing super admin.
    @GetMapping("/admins")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<PageResponse<AdminAccountResponse>> admins(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(adminService.admins(page, size));
    }

    @PostMapping("/admins")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<AdminAccountResponse>> createAdmin(
            @Valid @RequestBody CreateAdminRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Administrator created", adminService.createAdmin(request)));
    }

    // Products
    @GetMapping("/products")
    public ApiResponse<PageResponse<ProductAdminResponse>> products(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(adminService.products(page, size));
    }

    @PostMapping("/products")
    public ResponseEntity<ApiResponse<ProductAdminResponse>> createProduct(
            @Valid @RequestBody ProductAdminRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Product created", adminService.createProduct(request)));
    }

    @PutMapping("/products/{id}")
    public ApiResponse<ProductAdminResponse> updateProduct(
            @PathVariable Long id, @Valid @RequestBody ProductAdminRequest request) {
        return ApiResponse.ok("Product updated", adminService.updateProduct(id, request));
    }

    @DeleteMapping("/products/{id}")
    public ApiResponse<Void> deleteProduct(@PathVariable Long id) {
        adminService.deleteProduct(id);
        return ApiResponse.ok("Product deleted", null);
    }

    @PutMapping("/inventory/{variantId}")
    public ApiResponse<ProductAdminResponse> adjustStock(
            @PathVariable Long variantId,
            @RequestParam int delta,
            @RequestParam(required = false) String notes) {
        return ApiResponse.ok("Stock updated", adminService.adjustStock(variantId, delta, notes));
    }

    // Categories
    @GetMapping("/categories")
    public ApiResponse<List<CategoryResponse>> categories() {
        return ApiResponse.ok(adminService.categories());
    }

    @PostMapping("/categories")
    public ResponseEntity<ApiResponse<CategoryResponse>> createCategory(
            @Valid @RequestBody CategoryAdminRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Category created", adminService.createCategory(request)));
    }

    @PutMapping("/categories/{id}")
    public ApiResponse<CategoryResponse> updateCategory(
            @PathVariable Long id, @Valid @RequestBody CategoryAdminRequest request) {
        return ApiResponse.ok("Category updated", adminService.updateCategory(id, request));
    }

    @DeleteMapping("/categories/{id}")
    public ApiResponse<Void> deleteCategory(@PathVariable Long id) {
        adminService.deleteCategory(id);
        return ApiResponse.ok("Category deleted", null);
    }

    // Orders
    @GetMapping("/orders")
    public ApiResponse<PageResponse<OrderResponse>> orders(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(adminService.orders(status, page, size));
    }

    @PutMapping("/orders/{id}/status")
    public ApiResponse<OrderResponse> updateOrderStatus(
            @PathVariable String id, @Valid @RequestBody OrderStatusRequest request) {
        return ApiResponse.ok("Status updated", adminService.updateOrderStatus(id, request));
    }

    @PostMapping("/orders/{id}/shipment")
    public ApiResponse<OrderResponse> createShipment(
            @PathVariable String id, @Valid @RequestBody ShipmentAdminRequest request) {
        return ApiResponse.ok("Shipment added", adminService.createShipment(id, request));
    }

    @PostMapping("/refunds/{id}/process")
    public ApiResponse<Void> processRefund(
            @PathVariable Long id, @Valid @RequestBody RefundProcessRequest request) {
        adminService.processRefund(id, request);
        return ApiResponse.ok("Refund processed", null);
    }

    // Customers
    @GetMapping("/customers")
    public ApiResponse<PageResponse<com.jothienterprises.admin.dto.CustomerAdminResponse>> customers(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(adminService.customers(page, size));
    }

    // Coupons
    @GetMapping("/coupons")
    public ApiResponse<List<CouponAdminResponse>> coupons() {
        return ApiResponse.ok(adminService.coupons());
    }

    @PostMapping("/coupons")
    public ResponseEntity<ApiResponse<CouponAdminResponse>> createCoupon(
            @Valid @RequestBody CouponAdminRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Coupon created", adminService.createCoupon(request)));
    }

    @PutMapping("/coupons/{id}")
    public ApiResponse<CouponAdminResponse> updateCoupon(
            @PathVariable Long id, @Valid @RequestBody CouponAdminRequest request) {
        return ApiResponse.ok("Coupon updated", adminService.updateCoupon(id, request));
    }

    @DeleteMapping("/coupons/{id}")
    public ApiResponse<Void> deleteCoupon(@PathVariable Long id) {
        adminService.deleteCoupon(id);
        return ApiResponse.ok("Coupon deleted", null);
    }

    // Reviews
    @GetMapping("/reviews")
    public ApiResponse<PageResponse<com.jothienterprises.admin.dto.ReviewAdminResponse>> reviews(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(adminService.reviews(page, size));
    }

    @PutMapping("/reviews/{id}/approve")
    public ApiResponse<com.jothienterprises.admin.dto.ReviewAdminResponse> approveReview(
            @PathVariable Long id, @RequestParam(defaultValue = "true") boolean approved) {
        return ApiResponse.ok("Review updated", adminService.approveReview(id, approved));
    }

    @DeleteMapping("/reviews/{id}")
    public ApiResponse<Void> deleteReview(@PathVariable Long id) {
        adminService.deleteReview(id);
        return ApiResponse.ok("Review deleted", null);
    }

    @GetMapping("/inventory")
    public ApiResponse<List<com.jothienterprises.admin.dto.InventoryAdminResponse>> inventory() {
        return ApiResponse.ok(adminService.inventory());
    }

    @GetMapping("/payments")
    public ApiResponse<List<com.jothienterprises.admin.dto.PaymentAdminResponse>> payments() {
        return ApiResponse.ok(adminService.payments());
    }

    @GetMapping("/refunds")
    public ApiResponse<List<com.jothienterprises.admin.dto.RefundAdminResponse>> refunds() {
        return ApiResponse.ok(adminService.refunds());
    }

    @GetMapping("/reports/summary")
    public ApiResponse<com.jothienterprises.admin.dto.ReportsResponse> reports() {
        return ApiResponse.ok(adminService.reports());
    }

    @PutMapping("/customers/{id}/status")
    public ApiResponse<com.jothienterprises.admin.dto.CustomerAdminResponse> setCustomerStatus(
            @PathVariable Long id, @RequestParam boolean enabled, @RequestParam boolean locked) {
        return ApiResponse.ok("Customer updated", adminService.setCustomerStatus(id, enabled, locked));
    }
}
