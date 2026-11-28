package com.jothienterprises.order.controller;

import com.jothienterprises.common.ApiResponse;
import com.jothienterprises.common.PageResponse;
import com.jothienterprises.order.dto.CreateOrderRequest;
import com.jothienterprises.order.dto.CreateOrderResponse;
import com.jothienterprises.order.dto.OrderResponse;
import com.jothienterprises.order.dto.OrderSummaryResponse;
import com.jothienterprises.order.service.InvoiceService;
import com.jothienterprises.order.service.OrderService;
import com.jothienterprises.refund.dto.RefundResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Orders", description = "Order placement, history, cancellation and invoices")
@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {

    private final OrderService orderService;
    private final InvoiceService invoiceService;

    public OrderController(OrderService orderService, InvoiceService invoiceService) {
        this.orderService = orderService;
        this.invoiceService = invoiceService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CreateOrderResponse>> place(
            Principal principal, @Valid @RequestBody CreateOrderRequest request) {
        return ResponseEntity.status(201)
                .body(ApiResponse.ok("Order created — awaiting payment", orderService.placeOrder(principal.getName(), request)));
    }

    @GetMapping
    public ApiResponse<PageResponse<OrderSummaryResponse>> list(
            Principal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(orderService.listOrders(principal.getName(), page, size));
    }

    @GetMapping("/{orderNumber}")
    public ApiResponse<OrderResponse> detail(Principal principal, @PathVariable String orderNumber) {
        return ApiResponse.ok(orderService.getOrder(principal.getName(), orderNumber));
    }

    @PostMapping("/{orderNumber}/cancel")
    public ApiResponse<Void> cancel(Principal principal, @PathVariable String orderNumber) {
        orderService.cancelOrder(principal.getName(), orderNumber);
        return ApiResponse.ok("Order cancelled", null);
    }

    @PostMapping("/{orderNumber}/refund")
    public ApiResponse<RefundResponse> requestRefund(
            Principal principal,
            @PathVariable String orderNumber,
            @RequestParam(defaultValue = "Customer request") String reason) {
        return ApiResponse.ok("Refund requested", orderService.requestRefund(principal.getName(), orderNumber, reason));
    }

    @GetMapping(value = "/{orderNumber}/invoice", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> invoice(Principal principal, @PathVariable String orderNumber) {
        byte[] pdf = invoiceService.generate(principal.getName(), orderNumber);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=invoice-" + orderNumber + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
