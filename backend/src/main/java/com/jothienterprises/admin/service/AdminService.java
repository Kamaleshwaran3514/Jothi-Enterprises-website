package com.jothienterprises.admin.service;

import com.jothienterprises.admin.dto.AdminAccountResponse;
import com.jothienterprises.admin.dto.CategoryAdminRequest;
import com.jothienterprises.admin.dto.CreateAdminRequest;
import com.jothienterprises.admin.dto.CouponAdminRequest;
import com.jothienterprises.admin.dto.CouponAdminResponse;
import com.jothienterprises.admin.dto.InventoryAdminResponse;
import com.jothienterprises.admin.dto.PaymentAdminResponse;
import com.jothienterprises.admin.dto.RefundAdminResponse;
import com.jothienterprises.admin.dto.ReportsResponse;
import com.jothienterprises.admin.dto.CustomerAdminResponse;
import com.jothienterprises.admin.dto.DashboardResponse;
import com.jothienterprises.admin.dto.OrderStatusRequest;
import com.jothienterprises.admin.dto.ProductAdminRequest;
import com.jothienterprises.admin.dto.ProductAdminResponse;
import com.jothienterprises.admin.dto.RefundProcessRequest;
import com.jothienterprises.admin.dto.ReviewAdminResponse;
import com.jothienterprises.admin.dto.ShipmentAdminRequest;
import com.jothienterprises.category.dto.CategoryResponse;
import com.jothienterprises.category.entity.Category;
import com.jothienterprises.category.repository.CategoryRepository;
import com.jothienterprises.common.PageResponse;
import com.jothienterprises.coupon.entity.Coupon;
import com.jothienterprises.coupon.repository.CouponRepository;
import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.exception.ResourceNotFoundException;
import com.jothienterprises.inventory.entity.Inventory;
import com.jothienterprises.inventory.repository.InventoryRepository;
import com.jothienterprises.inventory.service.InventoryService;
import com.jothienterprises.order.dto.OrderResponse;
import com.jothienterprises.order.dto.OrderSummaryResponse;
import com.jothienterprises.order.entity.Order;
import com.jothienterprises.order.repository.OrderRepository;
import com.jothienterprises.order.service.OrderService;
import com.jothienterprises.payment.entity.Payment;
import com.jothienterprises.payment.entity.Refund;
import com.jothienterprises.payment.repository.PaymentRepository;
import com.jothienterprises.payment.repository.RefundRepository;
import com.jothienterprises.payment.service.RazorpayService;
import com.jothienterprises.product.entity.Product;
import com.jothienterprises.product.entity.ProductImage;
import com.jothienterprises.product.entity.ProductVariant;
import com.jothienterprises.product.repository.ProductRepository;
import com.jothienterprises.product.repository.ProductVariantRepository;
import com.jothienterprises.review.entity.Review;
import com.jothienterprises.review.repository.ReviewRepository;
import com.jothienterprises.shipment.entity.Shipment;
import com.jothienterprises.shipment.repository.ShipmentRepository;
import com.jothienterprises.user.entity.Role;
import com.jothienterprises.user.entity.User;
import com.jothienterprises.user.repository.RoleRepository;
import com.jothienterprises.user.repository.UserRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** All operations here are guarded by ROLE_ADMIN at the controller layer. */
@Service
@Transactional(readOnly = true)
public class AdminService {

    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final CouponRepository couponRepository;
    private final ReviewRepository reviewRepository;
    private final InventoryRepository inventoryRepository;
    private final InventoryService inventoryService;
    private final ShipmentRepository shipmentRepository;
    private final RefundRepository refundRepository;
    private final RazorpayService razorpayService;
    private final OrderService orderService;

    public AdminService(ProductRepository productRepository,
                        ProductVariantRepository variantRepository,
                        CategoryRepository categoryRepository,
                        UserRepository userRepository,
                        RoleRepository roleRepository,
                        PasswordEncoder passwordEncoder,
                        OrderRepository orderRepository,
                        PaymentRepository paymentRepository,
                        CouponRepository couponRepository,
                        ReviewRepository reviewRepository,
                        InventoryRepository inventoryRepository,
                        InventoryService inventoryService,
                        ShipmentRepository shipmentRepository,
                        RefundRepository refundRepository,
                        RazorpayService razorpayService,
                        OrderService orderService) {
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.couponRepository = couponRepository;
        this.reviewRepository = reviewRepository;
        this.inventoryRepository = inventoryRepository;
        this.inventoryService = inventoryService;
        this.shipmentRepository = shipmentRepository;
        this.refundRepository = refundRepository;
        this.razorpayService = razorpayService;
        this.orderService = orderService;
    }

    // ---------- Administrator accounts (super admin only) ----------
    public PageResponse<AdminAccountResponse> admins(int page, int size) {
        return PageResponse.from(userRepository.findAdmins(PageRequest.of(page, size)).map(this::toAdminAccount));
    }

    @Transactional
    public AdminAccountResponse createAdmin(CreateAdminRequest request) {
        String email = request.email().trim().toLowerCase();
        String phone = request.mobile().replaceAll("[^0-9]", "");
        if (phone.length() == 12 && phone.startsWith("91")) {
            phone = phone.substring(2);
        }
        if (!phone.matches("[6-9][0-9]{9}")) {
            throw new BadRequestException("Enter a valid Indian mobile number");
        }
        if (userRepository.existsByEmail(email)) {
            throw new BadRequestException("An account with this email already exists");
        }
        if (userRepository.existsByPhone(phone)) {
            throw new BadRequestException("An account with this mobile number already exists");
        }

        Role role = roleRepository.findByName(request.superAdmin() ? "ROLE_SUPER_ADMIN" : "ROLE_ADMIN")
                .orElseThrow(() -> new IllegalStateException("Admin role missing — check Flyway migrations"));
        User admin = new User(
                request.fullName().trim(), email, passwordEncoder.encode(UUID.randomUUID().toString()));
        admin.setPhone(phone);
        admin.setEnabled(true);
        admin.getRoles().add(role);
        userRepository.save(admin);
        return toAdminAccount(admin);
    }

    private AdminAccountResponse toAdminAccount(User user) {
        List<String> roles = user.getRoles().stream().map(Role::getName).sorted().toList();
        return new AdminAccountResponse(
                user.getId(), user.getFullName(), user.getEmail(), user.getPhone(), roles, user.isEnabled());
    }

    // ---------- Dashboard ----------
    public DashboardResponse dashboard() {
        BigDecimal revenue = orderRepository.findAll().stream()
                .filter(Order::isPaid)
                .map(Order::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long lowStock = inventoryRepository.findAll().stream()
                .filter(inventory -> inventory.getAvailableToPromise() < inventory.getLowStockThreshold())
                .count();
        long pending = orderRepository.findAll().stream()
                .filter(order -> Order.Status.PENDING_PAYMENT.equals(order.getStatus()))
                .count();
        List<OrderSummaryResponse> recent = orderRepository.findTop5ByOrderByCreatedAtDesc().stream()
                .map(order -> new OrderSummaryResponse(
                        order.getOrderNumber(), order.getStatus(), order.getPaymentStatus(),
                        order.getTotal(), order.getItems().size(), order.getCreatedAt()))
                .toList();
        return new DashboardResponse(
                orderRepository.count(), revenue, userRepository.count(), productRepository.count(),
                lowStock, pending, recent);
    }

    // ---------- Products ----------
    public PageResponse<ProductAdminResponse> products(int page, int size) {
        Page<Product> products = productRepository.findAll(PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50)));
        return PageResponse.from(products.map(this::toProductResponse));
    }

    @Transactional
    public ProductAdminResponse createProduct(ProductAdminRequest request) {
        if (productRepository.findBySlug(request.slug()).isPresent()) {
            throw new BadRequestException("A product with this slug already exists");
        }
        Product product = new Product(
                request.name(), request.slug(), request.shortDescription(), request.description(),
                request.price(), request.featured(), request.newArrival());
        product.setBrand(request.brand());
        product.setActive(request.active());
        if (request.categoryId() != null) {
            product.setCategory(categoryRepository.findById(request.categoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found")));
        }
        product.addImage(new ProductImage(
                request.imageUrl() == null ? "/brand/logo-mark.svg" : request.imageUrl(),
                request.name(), 0, true));
        product.addVariant(new ProductVariant(
                "JE-" + request.slug().toUpperCase(), "Standard", request.price(), request.compareAtPrice()));
        Product saved = productRepository.save(product);

        ProductVariant variant = saved.getVariants().get(0);
        Inventory inventory = new Inventory(0);
        inventory.setVariant(variant);
        inventoryRepository.save(inventory);
        return toProductResponse(saved);
    }

    @Transactional
    public ProductAdminResponse updateProduct(Long id, ProductAdminRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
        product.setName(request.name());
        product.setSlug(request.slug());
        product.setShortDescription(request.shortDescription());
        product.setDescription(request.description());
        product.setBrand(request.brand());
        product.setDisplayPrice(request.price());
        product.setFeatured(request.featured());
        product.setNewArrival(request.newArrival());
        product.setActive(request.active());
        if (request.categoryId() != null) {
            product.setCategory(categoryRepository.findById(request.categoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found")));
        }
        if (!product.getVariants().isEmpty()) {
            ProductVariant variant = product.getVariants().get(0);
            variant.setPrice(request.price());
            variant.setCompareAtPrice(request.compareAtPrice());
            variantRepository.save(variant);
        }
        return toProductResponse(productRepository.save(product));
    }

    @Transactional
    public void deleteProduct(Long id) {
        productRepository.deleteById(id);
    }

    @Transactional
    public ProductAdminResponse adjustStock(Long variantId, int delta, String notes) {
        inventoryService.adminAdjust(variantId, delta, notes);
        ProductVariant variant = variantRepository.findById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("Variant not found"));
        return toProductResponse(variant.getProduct());
    }

    private ProductAdminResponse toProductResponse(Product product) {
        int stock = inventoryRepository.findAllByVariantProductId(product.getId()).stream()
                .mapToInt(Inventory::getAvailableToPromise)
                .sum();
        return new ProductAdminResponse(
                product.getId(),
                product.getVariants().isEmpty() ? null : product.getVariants().get(0).getId(),
                product.getName(), product.getSlug(), product.getDisplayPrice(),
                product.getCategory() == null ? null : product.getCategory().getName(),
                product.getImages().isEmpty() ? null : product.getImages().get(0).getImageUrl(),
                product.isActive(), product.isFeatured(), product.isNewArrival(), stock);
    }

    // ---------- Categories ----------
    public List<CategoryResponse> categories() {
        return categoryRepository.findAllByActiveTrueOrderBySortOrderAscNameAsc().stream()
                .map(category -> new CategoryResponse(
                        category.getId(), category.getName(), category.getSlug(), category.getDescription(),
                        category.getImageUrl(), productRepository.countByCategoryId(category.getId())))
                .toList();
    }

    @Transactional
    public CategoryResponse createCategory(CategoryAdminRequest request) {
        Category category = new Category(request.name(), request.slug(), request.description(),
                request.imageUrl(), request.sortOrder());
        category.setActive(request.active());
        return toCategoryResponse(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponse updateCategory(Long id, CategoryAdminRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        category.setName(request.name());
        category.setSlug(request.slug());
        category.setDescription(request.description());
        category.setImageUrl(request.imageUrl());
        category.setSortOrder(request.sortOrder());
        category.setActive(request.active());
        return toCategoryResponse(categoryRepository.save(category));
    }

    @Transactional
    public void deleteCategory(Long id) {
        if (productRepository.existsByCategoryId(id)) {
            throw new BadRequestException("Move products out of this category before deleting it");
        }
        categoryRepository.deleteById(id);
    }

    private CategoryResponse toCategoryResponse(Category category) {
        return new CategoryResponse(category.getId(), category.getName(), category.getSlug(),
                category.getDescription(), category.getImageUrl(), productRepository.countByCategoryId(category.getId()));
    }

    // ---------- Orders ----------
    public PageResponse<OrderResponse> orders(String status, int page, int size) {
        Page<Order> orders = orderRepository.findAll(
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50)));
        List<OrderResponse> content = orders.getContent().stream()
                .filter(order -> status == null || status.isBlank() || order.getStatus().equalsIgnoreCase(status))
                .map(orderService::toResponse)
                .toList();
        return new PageResponse<>(content, orders.getNumber(), orders.getSize(),
                content.size(), orders.getTotalPages(), orders.isFirst(), orders.isLast());
    }

    @Transactional
    public OrderResponse updateOrderStatus(String id, OrderStatusRequest request) {
        Order order = findOrder(id);
        order.setStatus(request.status().trim().toUpperCase());
        return orderService.toResponse(orderRepository.save(order));
    }

    @Transactional
    public OrderResponse createShipment(String id, ShipmentAdminRequest request) {
        Order order = findOrder(id);
        boolean cod = "COD".equals(order.getPaymentMethod());
        if (!order.isPaid() && !cod) {
            throw new BadRequestException("Only paid orders or confirmed COD orders can be shipped");
        }
        Shipment shipment = new Shipment(order, request.carrier(), request.trackingNumber());
        shipment.setStatus(request.status() == null ? "SHIPPED" : request.status().trim().toUpperCase());
        shipment.setShippedAt(LocalDateTime.now(ZoneOffset.UTC));
        shipmentRepository.save(shipment);
        order.setStatus(Order.Status.SHIPPED);
        orderRepository.save(order);
        return orderService.toResponse(order);
    }

    @Transactional
    public com.jothienterprises.payment.dto.PaymentResponse processRefund(Long refundId, RefundProcessRequest request) {
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Refund not found"));
        if (!"REQUESTED".equals(refund.getStatus())) {
            throw new BadRequestException("This refund has already been processed");
        }
        if (!request.approve()) {
            refund.setStatus("REJECTED");
            refundRepository.save(refund);
            Order order = refund.getOrder();
            order.setStatus(Order.Status.PAID);
            orderRepository.save(order);
            return null;
        }

        Payment payment = refund.getPayment();
        String providerRefundId = razorpayService.refundPayment(
                payment == null ? null : payment.getProviderPaymentId(), refund.getAmount());
        refund.setStatus("PROCESSED");
        refund.setProviderRefundId(providerRefundId);
        refundRepository.save(refund);

        Order order = refund.getOrder();
        order.setStatus(Order.Status.REFUNDED);
        order.setPaymentStatus(Order.PaymentStatus.REFUNDED);
        orderRepository.save(order);
        if (payment != null) {
            payment.setStatus(Order.PaymentStatus.REFUNDED);
            paymentRepository.save(payment);
        }
        for (var item : order.getItems()) {
            if (item.getVariantId() != null) {
                inventoryService.restock(item.getVariantId(), item.getQuantity(), order.getId());
            }
        }
        return null;
    }

    /** Accepts either the public alphanumeric order number or a legacy numeric database id. */
    private Order findOrder(String idOrNumber) {
        if (idOrNumber != null && idOrNumber.matches("\\d+")) {
            try {
                return orderRepository.findById(Long.valueOf(idOrNumber))
                        .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
            } catch (NumberFormatException ignored) {
                // Fall through to order-number lookup.
            }
        }
        return orderRepository.findByOrderNumber(idOrNumber == null ? "" : idOrNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
    }

    // ---------- Customers ----------
    public PageResponse<CustomerAdminResponse> customers(int page, int size) {
        Page<User> users = userRepository.findAll(PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50)));
        return PageResponse.from(users.map(user -> new CustomerAdminResponse(
                user.getId(), user.getFullName(), user.getEmail(), user.getPhone(),
                user.isEnabled(), user.isLocked(),
                user.getRoles().stream().map(Role::getName).toList(),
                orderRepository.countByUserId(user.getId()),
                user.getCreatedAt())));
    }

    // ---------- Coupons ----------
    public List<CouponAdminResponse> coupons() {
        return couponRepository.findAll().stream().map(this::toCouponAdminResponse).toList();
    }

    @Transactional
    public CouponAdminResponse createCoupon(CouponAdminRequest request) {
        if (couponRepository.findByCode(request.code().trim().toUpperCase()).isPresent()) {
            throw new BadRequestException("Coupon code already exists");
        }
        Coupon coupon = new Coupon();
        coupon.apply(request.code(), request.description(), request.discountType(), request.discountValue(),
                request.minOrderAmount(), request.maxDiscount(), request.usageLimit(), request.active());
        return toCouponResponse(couponRepository.save(coupon));
    }

    @Transactional
    public CouponAdminResponse updateCoupon(Long id, CouponAdminRequest request) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Coupon not found"));
        coupon.apply(request.code(), request.description(), request.discountType(), request.discountValue(),
                request.minOrderAmount(), request.maxDiscount(), request.usageLimit(), request.active());
        return toCouponResponse(couponRepository.save(coupon));
    }

    @Transactional
    public void deleteCoupon(Long id) {
        couponRepository.deleteById(id);
    }

    private CouponAdminResponse toCouponAdminResponse(Coupon coupon) {
        return toCouponResponse(coupon);
    }

    private CouponAdminResponse toCouponResponse(Coupon coupon) {
        return new CouponAdminResponse(coupon.getId(), coupon.getCode(), coupon.getDescription(),
                coupon.getDiscountType() == null ? null : coupon.getDiscountType().name(),
                coupon.getDiscountValue(), coupon.getMinOrderAmount(), coupon.getMaxDiscount(),
                coupon.getUsageLimit(), coupon.getUsedCount(), coupon.isActive());
    }

    // ---------- Reviews ----------
    public PageResponse<ReviewAdminResponse> reviews(int page, int size) {
        Page<Review> reviews = reviewRepository.findAll(PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50)));
        return PageResponse.from(reviews.map(this::toReviewResponse));
    }

    @Transactional
    public ReviewAdminResponse approveReview(Long id, boolean approved) {
        Review review = reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found"));
        review.setApproved(approved);
        return toReviewResponse(reviewRepository.save(review));
    }

    @Transactional
    public void deleteReview(Long id) {
        reviewRepository.deleteById(id);
    }

    private ReviewAdminResponse toReviewResponse(Review review) {
        return new ReviewAdminResponse(
                review.getId(), review.getProduct().getName(), review.getUser().getEmail(),
                review.getRating(), review.getTitle(), review.getComment(), review.isApproved(),
                review.getCreatedAt());
    }

    // ---------- Inventory ----------
    public List<InventoryAdminResponse> inventory() {
        return inventoryRepository.findAll().stream().map(inventory -> {
            var variant = inventory.getVariant();
            return new InventoryAdminResponse(
                    variant.getId(),
                    variant.getSku(),
                    variant.getProduct().getName(),
                    variant.getName(),
                    variant.getPrice(),
                    inventory.getAvailableToPromise(),
                    inventory.getQuantityReserved(),
                    inventory.getQuantityAvailable(),
                    inventory.getLowStockThreshold(),
                    inventory.getAvailableToPromise() < inventory.getLowStockThreshold());
        }).toList();
    }

    // ---------- Payment records ----------
    public List<PaymentAdminResponse> payments() {
        return paymentRepository.findAll().stream().map(payment -> new PaymentAdminResponse(
                payment.getId(),
                payment.getOrder().getOrderNumber(),
                payment.getProvider(),
                payment.getPaymentMethod(),
                payment.getStatus(),
                payment.getAmount(),
                payment.getProviderOrderId(),
                payment.getProviderPaymentId(),
                payment.isSignatureVerified(),
                payment.getPaidAt(),
                payment.getCreatedAt())).toList();
    }

    // ---------- Refund records ----------
    public List<RefundAdminResponse> refunds() {
        return refundRepository.findAll().stream().map(refund -> new RefundAdminResponse(
                refund.getId(), refund.getOrder().getOrderNumber(), refund.getAmount(),
                refund.getReason(), refund.getStatus(), refund.getProviderRefundId(),
                refund.getCreatedAt())).toList();
    }

    // ---------- Customer status ----------
    @Transactional
    public CustomerAdminResponse setCustomerStatus(Long id, boolean enabled, boolean locked) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        user.setEnabled(enabled);
        user.setLocked(locked);
        userRepository.save(user);
        return new CustomerAdminResponse(user.getId(), user.getFullName(), user.getEmail(), user.getPhone(),
                user.isEnabled(), user.isLocked(),
                user.getRoles().stream().map(Role::getName).toList(),
                orderRepository.countByUserId(user.getId()), user.getCreatedAt());
    }

    // ---------- Reports ----------
    public ReportsResponse reports() {
        List<Order> orders = orderRepository.findAll();
        long paid = orders.stream().filter(Order::isPaid).count();
        long pending = orders.stream().filter(o -> Order.Status.PENDING_PAYMENT.equals(o.getStatus())).count();
        long cod = orders.stream().filter(o -> "COD".equals(o.getPaymentMethod())).count();
        long cancelled = orders.stream().filter(o -> Order.Status.CANCELLED.equals(o.getStatus())).count();
        BigDecimal revenue = orders.stream().filter(Order::isPaid)
                .map(Order::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);

        java.util.Map<String, ReportsResponse.TopProduct> top = new java.util.LinkedHashMap<>();
        for (Order order : orders) {
            for (var item : order.getItems()) {
                ReportsResponse.TopProduct existing = top.get(item.getSku());
                ReportsResponse.TopProduct updated = new ReportsResponse.TopProduct(
                        item.getProductName(), item.getSku(),
                        (existing == null ? 0 : existing.unitsSold()) + item.getQuantity(),
                        (existing == null ? BigDecimal.ZERO : existing.revenue()).add(item.getLineTotal()));
                top.put(item.getSku(), updated);
            }
        }
        List<ReportsResponse.TopProduct> topProducts = top.values().stream()
                .sorted((a, b) -> b.revenue().compareTo(a.revenue()))
                .limit(5).toList();

        long lowStock = inventoryRepository.findAll().stream()
                .filter(i -> i.getAvailableToPromise() < i.getLowStockThreshold()).count();
        return new ReportsResponse(revenue, orders.size(), paid, pending, cod, cancelled,
                userRepository.count(), lowStock, topProducts);
    }
}
