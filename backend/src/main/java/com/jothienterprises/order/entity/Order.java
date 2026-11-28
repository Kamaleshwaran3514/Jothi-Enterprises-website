package com.jothienterprises.order.entity;

import com.jothienterprises.common.BaseEntity;
import com.jothienterprises.payment.entity.Payment;
import com.jothienterprises.user.entity.User;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
public class Order extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_number", nullable = false, unique = true, length = 40)
    private String orderNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal subtotal;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal discount;

    @Column(name = "delivery_charge", nullable = false, precision = 12, scale = 2)
    private BigDecimal deliveryCharge;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal tax;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal total;

    @Column(name = "coupon_code", length = 50)
    private String couponCode;

    @Column(name = "address_snapshot", nullable = false, columnDefinition = "TEXT")
    private String addressSnapshot;

    @Column(name = "payment_status", nullable = false, length = 30)
    private String paymentStatus;

    @Column(name = "payment_method", nullable = false, length = 20)
    private String paymentMethod = "ONLINE";

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();

    @OneToOne(mappedBy = "order", cascade = CascadeType.ALL)
    private Payment payment;

    protected Order() {
        // JPA
    }

    public Order(User user, String orderNumber, String addressSnapshot, String couponCode,
                 BigDecimal subtotal, BigDecimal discount, BigDecimal deliveryCharge,
                 BigDecimal tax, BigDecimal total) {
        this.user = user;
        this.orderNumber = orderNumber;
        this.addressSnapshot = addressSnapshot;
        this.couponCode = couponCode;
        this.subtotal = subtotal;
        this.discount = discount;
        this.deliveryCharge = deliveryCharge;
        this.tax = tax;
        this.total = total;
        this.status = Status.PENDING_PAYMENT;
        this.paymentStatus = PaymentStatus.PENDING;
    }

    public static final class Status {
        public static final String PENDING_PAYMENT = "PENDING_PAYMENT";
        public static final String PAID = "PAID";
        public static final String PROCESSING = "PROCESSING";
        public static final String SHIPPED = "SHIPPED";
        public static final String DELIVERED = "DELIVERED";
        public static final String CANCELLED = "CANCELLED";
        public static final String REFUND_REQUESTED = "REFUND_REQUESTED";
        public static final String REFUNDED = "REFUNDED";

        private Status() { }
    }

    public static final class PaymentStatus {
        public static final String PENDING = "PENDING";
        public static final String PENDING_COD = "PENDING_COD";
        public static final String AUTHORIZED = "AUTHORIZED";
        public static final String CAPTURED = "CAPTURED";
        public static final String FAILED = "FAILED";
        public static final String REFUNDED = "REFUNDED";

        private PaymentStatus() { }
    }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public Long getId() { return id; }
    public String getOrderNumber() { return orderNumber; }
    public User getUser() { return user; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public BigDecimal getSubtotal() { return subtotal; }
    public BigDecimal getDiscount() { return discount; }
    public BigDecimal getDeliveryCharge() { return deliveryCharge; }
    public BigDecimal getTax() { return tax; }
    public BigDecimal getTotal() { return total; }
    public String getCouponCode() { return couponCode; }
    public String getAddressSnapshot() { return addressSnapshot; }
    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
    public List<OrderItem> getItems() { return items; }
    public Payment getPayment() { return payment; }
    public void setPayment(Payment payment) { this.payment = payment; }

    public void addItem(OrderItem item) {
        items.add(item);
        item.setOrder(this);
    }

    public boolean isPaid() {
        return Order.PaymentStatus.CAPTURED.equals(paymentStatus)
                || Order.PaymentStatus.AUTHORIZED.equals(paymentStatus);
    }
}
