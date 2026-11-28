package com.jothienterprises.payment.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.exception.ResourceNotFoundException;
import com.jothienterprises.inventory.service.InventoryService;
import com.jothienterprises.order.dto.OrderResponse;
import com.jothienterprises.order.entity.Order;
import com.jothienterprises.order.entity.OrderItem;
import com.jothienterprises.order.repository.OrderRepository;
import com.jothienterprises.order.service.OrderService;
import com.jothienterprises.payment.dto.PaymentVerificationRequest;
import com.jothienterprises.payment.entity.Payment;
import com.jothienterprises.payment.entity.RazorpayWebhookEvent;
import com.jothienterprises.payment.repository.PaymentRepository;
import com.jothienterprises.payment.repository.RazorpayWebhookEventRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Verifies payments and webhooks. An order is never paid on client assertion alone. */
@Service
@Transactional(readOnly = true)
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final RazorpayWebhookEventRepository webhookEventRepository;
    private final RazorpayService razorpayService;
    private final InventoryService inventoryService;
    private final OrderService orderService;
    private final ObjectMapper objectMapper;

    public PaymentService(PaymentRepository paymentRepository,
                          OrderRepository orderRepository,
                          RazorpayWebhookEventRepository webhookEventRepository,
                          RazorpayService razorpayService,
                          InventoryService inventoryService,
                          OrderService orderService,
                          ObjectMapper objectMapper) {
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.webhookEventRepository = webhookEventRepository;
        this.razorpayService = razorpayService;
        this.inventoryService = inventoryService;
        this.orderService = orderService;
        this.objectMapper = objectMapper;
    }

    /** Called after Razorpay Checkout returns. The signature is verified server-side. */
    @Transactional
    public OrderResponse verifyClientPayment(String email, PaymentVerificationRequest request) {
        Payment payment = paymentRepository.findByProviderOrderId(request.razorpayOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found"));
        Order order = payment.getOrder();
        if (!order.getUser().getEmail().equalsIgnoreCase(email)) {
            throw new ResourceNotFoundException("Payment record not found");
        }
        if (order.isPaid()) {
            return orderService.toResponse(order); // idempotent replay
        }

        razorpayService.verifyPaymentSignature(
                request.razorpayOrderId(), request.razorpayPaymentId(), request.razorpaySignature());
        markPaid(payment, request.razorpayPaymentId(), null, "client-verification");
        return orderService.toResponse(order);
    }

    /** Public webhook endpoint: signature first, then idempotency, then state changes. */
    @Transactional
    public void handleWebhook(String rawPayload, String signature) {
        razorpayService.verifyWebhookSignature(rawPayload, signature);

        JsonNode root;
        try {
            root = objectMapper.readTree(rawPayload);
        } catch (Exception ex) {
            throw new BadRequestException("Malformed webhook payload");
        }

        String eventId = firstNonBlank(
                root.path("payload").path("webhook").path("id").asText(null),
                root.path("event_id").asText(null));
        if (eventId == null) {
            throw new BadRequestException("Webhook event id is missing");
        }
        if (webhookEventRepository.findByEventId(eventId).isPresent()) {
            return; // already processed
        }

        RazorpayWebhookEvent event = new RazorpayWebhookEvent(
                eventId, root.path("event").asText("unknown"), rawPayload);
        try {
            webhookEventRepository.saveAndFlush(event);
        } catch (DataIntegrityViolationException duplicate) {
            return; // concurrent delivery of the same event
        }

        JsonNode paymentNode = root.path("payload").path("payment").path("entity");
        if (!paymentNode.isMissingNode() && paymentNode.isObject()) {
            String providerOrderId = paymentNode.path("order_id").asText(null);
            String providerPaymentId = paymentNode.path("id").asText(null);
            String method = paymentNode.path("method").asText(null);
            Payment payment = providerOrderId == null ? null
                    : paymentRepository.findByProviderOrderId(providerOrderId).orElse(null);

            if (payment != null) {
                String eventType = event.getEventType();
                if ("payment.captured".equals(eventType) || "payment.authorized".equals(eventType)) {
                    markPaid(payment, providerPaymentId, method, rawPayload);
                } else if ("payment.failed".equals(eventType)) {
                    markFailed(payment, rawPayload);
                }
            }
        }

        event.markProcessed();
        webhookEventRepository.save(event);
    }

    private void markPaid(Payment payment, String providerPaymentId, String method, String rawPayload) {
        if (payment.isSignatureVerified()
                && Order.PaymentStatus.CAPTURED.equals(payment.getStatus())) {
            return;
        }
        payment.markVerified(providerPaymentId, method, Order.PaymentStatus.CAPTURED, rawPayload);
        paymentRepository.save(payment);

        Order order = payment.getOrder();
        order.setPaymentStatus(Order.PaymentStatus.CAPTURED);
        order.setStatus(Order.Status.PAID);
        orderRepository.save(order);

        for (OrderItem item : order.getItems()) {
            if (item.getVariantId() != null) {
                inventoryService.deductOnPayment(item.getVariantId(), item.getQuantity(), order.getId());
            }
        }
    }

    private void markFailed(Payment payment, String rawPayload) {
        Order order = payment.getOrder();
        if (order.isPaid()) {
            return; // do not undo a captured payment on a late failure event
        }
        payment.setStatus(Order.PaymentStatus.FAILED);
        payment.setRawPayload(rawPayload);
        paymentRepository.save(payment);

        for (OrderItem item : order.getItems()) {
            if (item.getVariantId() != null) {
                inventoryService.release(item.getVariantId(), item.getQuantity(), order.getId());
            }
        }
        order.setPaymentStatus(Order.PaymentStatus.FAILED);
        order.setStatus(Order.Status.PENDING_PAYMENT);
        orderRepository.save(order);
    }

    private String firstNonBlank(String first, String second) {
        if (first != null && !first.isBlank()) return first;
        if (second != null && !second.isBlank()) return second;
        return null;
    }
}
