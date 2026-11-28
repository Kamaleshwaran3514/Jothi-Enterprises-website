package com.jothienterprises.order.service;

import com.jothienterprises.address.dto.AddressResponse;
import com.jothienterprises.address.service.AddressService;
import com.jothienterprises.cart.dto.CartItemResponse;
import com.jothienterprises.cart.dto.CartResponse;
import com.jothienterprises.cart.service.CartService;
import com.jothienterprises.common.PageResponse;
import com.jothienterprises.config.RazorpayProperties;
import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.exception.ResourceNotFoundException;
import com.jothienterprises.inventory.service.InventoryService;
import com.jothienterprises.order.dto.CreateOrderRequest;
import com.jothienterprises.order.dto.CreateOrderResponse;
import com.jothienterprises.order.dto.OrderItemResponse;
import com.jothienterprises.order.dto.OrderResponse;
import com.jothienterprises.order.dto.OrderSummaryResponse;
import com.jothienterprises.order.entity.Order;
import com.jothienterprises.order.entity.OrderItem;
import com.jothienterprises.order.repository.OrderRepository;
import com.jothienterprises.payment.dto.PaymentResponse;
import com.jothienterprises.payment.dto.RazorpayOrderResponse;
import com.jothienterprises.payment.entity.Payment;
import com.jothienterprises.payment.entity.Refund;
import com.jothienterprises.payment.repository.PaymentRepository;
import com.jothienterprises.payment.repository.RefundRepository;
import com.jothienterprises.shipment.repository.ShipmentRepository;
import com.jothienterprises.payment.service.RazorpayService;
import com.jothienterprises.refund.dto.RefundResponse;
import com.jothienterprises.shipment.dto.ShipmentResponse;
import com.jothienterprises.user.entity.User;
import com.jothienterprises.user.repository.UserRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class OrderService {

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final ShipmentRepository shipmentRepository;
    private final UserRepository userRepository;
    private final CartService cartService;
    private final AddressService addressService;
    private final InventoryService inventoryService;
    private final RazorpayService razorpayService;
    private final RazorpayProperties razorpayProperties;

    public OrderService(OrderRepository orderRepository,
                        PaymentRepository paymentRepository,
                        RefundRepository refundRepository,
                        ShipmentRepository shipmentRepository,
                        UserRepository userRepository,
                        CartService cartService,
                        AddressService addressService,
                        InventoryService inventoryService,
                        RazorpayService razorpayService,
                        RazorpayProperties razorpayProperties) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.shipmentRepository = shipmentRepository;
        this.userRepository = userRepository;
        this.cartService = cartService;
        this.addressService = addressService;
        this.inventoryService = inventoryService;
        this.razorpayService = razorpayService;
        this.razorpayProperties = razorpayProperties;
    }

    @Transactional
    public CreateOrderResponse placeOrder(String email, CreateOrderRequest request) {
        CartResponse cart = cartService.getCart(email);
        if (cart.items().isEmpty()) {
            throw new BadRequestException("Your cart is empty");
        }
        if (request.couponCode() != null && !request.couponCode().isBlank()
                && !request.couponCode().equalsIgnoreCase(cart.couponCode())) {
            cart = cartService.applyCoupon(email, request.couponCode());
        }

        User user = findUser(email);
        AddressResponse address = addressService.getForCheckout(email, request.addressId());
        Order order = new Order(
                user,
                generateOrderNumber(),
                snapshot(address),
                cart.couponCode(),
                cart.subtotal(), cart.discount(), cart.deliveryCharge(), cart.tax(), cart.total());
        Order saved = orderRepository.save(order);

        for (CartItemResponse item : cart.items()) {
            inventoryService.reserve(item.variantId(), item.quantity(), saved.getId());
            saved.addItem(new OrderItem(
                    item.variantId(), item.productName(), item.variantName(), item.sku(),
                    item.imageUrl(), item.unitPrice(), item.quantity()));
        }
        orderRepository.save(saved);

        Payment payment = new Payment(saved, saved.getTotal(), null);
        boolean cashOnDelivery = request.isCashOnDelivery();
        if (cashOnDelivery) {
            saved.setPaymentMethod("COD");
            saved.setStatus(Order.Status.PROCESSING);
            saved.setPaymentStatus(Order.PaymentStatus.PENDING_COD);
            payment.setProvider("COD");
            payment.setPaymentMethod("COD");
            payment.setStatus(Order.PaymentStatus.PENDING_COD);
        }
        paymentRepository.save(payment);

        String providerOrderId = cashOnDelivery ? null
                : razorpayService.createOrder(saved.getTotal(), saved.getOrderNumber());
        RazorpayOrderResponse razorpayOrder;
        if (providerOrderId == null) {
            razorpayOrder = RazorpayOrderResponse.disabled();
        } else {
            payment.setProviderOrderId(providerOrderId);
            paymentRepository.save(payment);
            String paise = saved.getTotal().multiply(BigDecimal.valueOf(100))
                    .setScale(0, RoundingMode.HALF_UP).toPlainString();
            razorpayOrder = new RazorpayOrderResponse(
                    true, razorpayProperties.getKeyId(), providerOrderId, paise, razorpayProperties.getCurrency());
        }

        orderRepository.save(saved);
        cartService.clear(email);
        return new CreateOrderResponse(toResponse(saved), razorpayOrder);
    }

    public PageResponse<OrderSummaryResponse> listOrders(String email, int page, int size) {
        User user = findUser(email);
        Page<Order> orders = orderRepository.findAllByUserIdOrderByCreatedAtDesc(
                user.getId(), PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50)));
        return PageResponse.from(orders.map(order -> new OrderSummaryResponse(
                order.getOrderNumber(),
                order.getStatus(),
                order.getPaymentStatus(),
                order.getTotal(),
                order.getItems().size(),
                order.getCreatedAt())));
    }

    public OrderResponse getOrder(String email, String orderNumber) {
        return toResponse(findOwnedOrder(email, orderNumber));
    }

    @Transactional
    public void cancelOrder(String email, String orderNumber) {
        Order order = findOwnedOrder(email, orderNumber);
        boolean cancellable = Order.Status.PENDING_PAYMENT.equals(order.getStatus())
                || ("COD".equals(order.getPaymentMethod())
                    && Order.Status.PROCESSING.equals(order.getStatus()));
        if (!cancellable) {
            throw new BadRequestException("Only unpaid orders can be cancelled. Request a refund instead.");
        }
        for (OrderItem item : order.getItems()) {
            if (item.getVariantId() != null) {
                inventoryService.release(item.getVariantId(), item.getQuantity(), order.getId());
            }
        }
        order.setStatus(Order.Status.CANCELLED);
        order.setPaymentStatus(Order.PaymentStatus.FAILED);
        paymentRepository.findByOrderId(order.getId()).ifPresent(payment -> {
            payment.setStatus(Order.PaymentStatus.FAILED);
            paymentRepository.save(payment);
        });
        orderRepository.save(order);
    }

    @Transactional
    public RefundResponse requestRefund(String email, String orderNumber, String reason) {
        Order order = findOwnedOrder(email, orderNumber);
        if (!order.isPaid()) {
            throw new BadRequestException("Only paid orders can be refunded");
        }
        if (refundRepository.findAllByOrderIdOrderByCreatedAtDesc(order.getId()).stream()
                .anyMatch(refund -> "REQUESTED".equals(refund.getStatus())
                        || "PROCESSED".equals(refund.getStatus()))) {
            throw new BadRequestException("A refund has already been requested for this order");
        }
        Payment payment = paymentRepository.findByOrderId(order.getId()).orElse(null);
        Refund refund = new Refund(order, payment, order.getTotal(), reason);
        refundRepository.save(refund);
        order.setStatus(Order.Status.REFUND_REQUESTED);
        orderRepository.save(order);
        return toRefundResponse(refund);
    }

    public List<RefundResponse> refunds(String email, String orderNumber) {
        Order order = findOwnedOrder(email, orderNumber);
        return refundRepository.findAllByOrderIdOrderByCreatedAtDesc(order.getId()).stream()
                .map(this::toRefundResponse).toList();
    }

    private Order findOwnedOrder(String email, String orderNumber) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (!order.getUser().getEmail().equalsIgnoreCase(email)) {
            throw new ResourceNotFoundException("Order not found");
        }
        return order;
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found"));
    }

    private String generateOrderNumber() {
        return "JE" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
    }

    private String snapshot(AddressResponse address) {
        return String.format("%s%n%s%n%s, %s%n%s %s, %s%nPhone: %s",
                address.label() == null ? "Delivery address" : address.label(),
                address.recipientName(),
                address.line1(),
                address.line2() == null ? "" : address.line2(),
                address.city(), address.state(), address.postalCode(), address.phone());
    }

    public OrderResponse toResponse(Order order) {
        Payment payment = paymentRepository.findByOrderId(order.getId()).orElse(null);
        PaymentResponse paymentResponse = payment == null ? null : new PaymentResponse(
                payment.getProvider(), payment.getProviderOrderId(), payment.getProviderPaymentId(),
                payment.getPaymentMethod(), payment.getStatus(), payment.getAmount(),
                payment.isSignatureVerified(), payment.getPaidAt());

        ShipmentResponse shipmentResponse = shipmentRepository.findAllByOrderIdOrderByCreatedAtDesc(order.getId())
                .stream().findFirst()
                .map(shipment -> new ShipmentResponse(
                        shipment.getCarrier(), shipment.getTrackingNumber(), shipment.getStatus(),
                        shipment.getShippedAt(), shipment.getDeliveredAt()))
                .orElse(null);

        List<RefundResponse> refunds = refundRepository.findAllByOrderIdOrderByCreatedAtDesc(order.getId())
                .stream().map(this::toRefundResponse).toList();

        List<OrderItemResponse> items = order.getItems().stream()
                .map(item -> new OrderItemResponse(
                        item.getProductName(), item.getVariantName(), item.getSku(), item.getImageUrl(),
                        item.getUnitPrice(), item.getQuantity(), item.getLineTotal()))
                .toList();

        return new OrderResponse(
                order.getOrderNumber(), order.getStatus(), order.getPaymentStatus(),
                order.getPaymentMethod(), items,
                order.getSubtotal(), order.getDiscount(), order.getDeliveryCharge(), order.getTax(),
                order.getTotal(), order.getAddressSnapshot(), paymentResponse, shipmentResponse,
                refunds, order.getCreatedAt());
    }

    private RefundResponse toRefundResponse(Refund refund) {
        return new RefundResponse(refund.getId(), refund.getAmount(), refund.getReason(),
                refund.getStatus(), refund.getProviderRefundId(), refund.getCreatedAt());
    }
}
