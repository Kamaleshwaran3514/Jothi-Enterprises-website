package com.jothienterprises.cart.service;

import com.jothienterprises.cart.dto.CartItemRequest;
import com.jothienterprises.cart.dto.CartItemResponse;
import com.jothienterprises.cart.dto.CartResponse;
import com.jothienterprises.cart.entity.Cart;
import com.jothienterprises.cart.entity.CartItem;
import com.jothienterprises.cart.repository.CartRepository;
import com.jothienterprises.common.PricingService;
import com.jothienterprises.coupon.service.CouponService;
import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.exception.ResourceNotFoundException;
import com.jothienterprises.inventory.entity.Inventory;
import com.jothienterprises.inventory.repository.InventoryRepository;
import com.jothienterprises.product.entity.Product;
import com.jothienterprises.product.entity.ProductImage;
import com.jothienterprises.product.entity.ProductVariant;
import com.jothienterprises.product.repository.ProductVariantRepository;
import com.jothienterprises.user.entity.User;
import com.jothienterprises.user.repository.UserRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CartService {

    private static final int MAX_QUANTITY = 10;

    private final CartRepository cartRepository;
    private final UserRepository userRepository;
    private final ProductVariantRepository variantRepository;
    private final InventoryRepository inventoryRepository;
    private final CouponService couponService;
    private final PricingService pricingService;

    public CartService(CartRepository cartRepository,
                       UserRepository userRepository,
                       ProductVariantRepository variantRepository,
                       InventoryRepository inventoryRepository,
                       CouponService couponService,
                       PricingService pricingService) {
        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
        this.variantRepository = variantRepository;
        this.inventoryRepository = inventoryRepository;
        this.couponService = couponService;
        this.pricingService = pricingService;
    }

    public CartResponse getCart(String email) {
        return toResponse(findOrCreateCart(email));
    }

    @Transactional
    public CartResponse addItem(String email, CartItemRequest request) {
        Cart cart = findOrCreateCart(email);
        ProductVariant variant = variantRepository.findById(request.variantId())
                .orElseThrow(() -> new ResourceNotFoundException("Product variant not found"));
        if (!variant.isActive()) {
            throw new BadRequestException("This variant is not available");
        }

        int available = availableQuantity(variant);
        Optional<CartItem> existing = findItem(cart, variant.getId());
        int desired = existing.map(CartItem::getQuantity).orElse(0) + request.quantity();
        validateQuantity(desired, available);

        if (existing.isPresent()) {
            existing.get().setQuantity(desired);
        } else {
            cart.addItem(new CartItem(variant, request.quantity()));
        }
        return toResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse updateItem(String email, Long variantId, int quantity) {
        Cart cart = findOrCreateCart(email);
        CartItem item = findItem(cart, variantId)
                .orElseThrow(() -> new ResourceNotFoundException("This item is not in your cart"));
        if (quantity <= 0) {
            cart.removeItem(item);
        } else {
            validateQuantity(quantity, availableQuantity(item.getVariant()));
            item.setQuantity(quantity);
        }
        return toResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse removeItem(String email, Long variantId) {
        Cart cart = findOrCreateCart(email);
        CartItem item = findItem(cart, variantId)
                .orElseThrow(() -> new ResourceNotFoundException("This item is not in your cart"));
        cart.removeItem(item);
        return toResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse clear(String email) {
        Cart cart = findOrCreateCart(email);
        for (CartItem item : new ArrayList<>(cart.getItems())) {
            cart.removeItem(item);
        }
        cart.setCouponCode(null);
        return toResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse applyCoupon(String email, String code) {
        Cart cart = findOrCreateCart(email);
        BigDecimal subtotal = subtotal(cart);
        couponService.validate(new com.jothienterprises.coupon.dto.CouponRequest(code), subtotal);
        cart.setCouponCode(couponService.normalize(code));
        return toResponse(cartRepository.save(cart));
    }

    @Transactional
    public CartResponse removeCoupon(String email) {
        Cart cart = findOrCreateCart(email);
        cart.setCouponCode(null);
        return toResponse(cartRepository.save(cart));
    }

    private Cart findOrCreateCart(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found"));
        return cartRepository.findByUserId(user.getId()).orElseGet(() -> new Cart(user));
    }

    private Optional<CartItem> findItem(Cart cart, Long variantId) {
        return cart.getItems().stream()
                .filter(item -> item.getVariant().getId().equals(variantId))
                .findFirst();
    }

    private int availableQuantity(ProductVariant variant) {
        return inventoryRepository.findByVariantId(variant.getId())
                .map(Inventory::getAvailableToPromise)
                .orElse(0);
    }

    private void validateQuantity(int requested, int available) {
        if (requested > MAX_QUANTITY) {
            throw new BadRequestException("Maximum " + MAX_QUANTITY + " units per product");
        }
        if (available <= 0) {
            throw new BadRequestException("This product is currently out of stock");
        }
        if (requested > available) {
            throw new BadRequestException("Only " + available + " units available");
        }
    }

    private BigDecimal subtotal(Cart cart) {
        return cart.getItems().stream()
                .map(item -> item.getVariant().getPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private CartResponse toResponse(Cart cart) {
        List<CartItemResponse> items = cart.getItems().stream()
                .map(this::toItemResponse)
                .toList();
        BigDecimal subtotal = items.stream()
                .map(CartItemResponse::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal discount = couponService.discountFor(cart.getCouponCode(), subtotal);
        PricingService.Totals totals = pricingService.totals(subtotal, discount);

        return new CartResponse(
                items,
                items.stream().mapToInt(CartItemResponse::quantity).sum(),
                subtotal,
                cart.getCouponCode(),
                totals.discount(),
                totals.deliveryCharge(),
                totals.tax(),
                totals.total());
    }

    private CartItemResponse toItemResponse(CartItem item) {
        ProductVariant variant = item.getVariant();
        Product product = variant.getProduct();
        String imageUrl = product.getImages().stream()
                .sorted(Comparator.comparingInt(ProductImage::getSortOrder))
                .map(ProductImage::getImageUrl)
                .findFirst()
                .orElse("");
        BigDecimal lineTotal = variant.getPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
        return new CartItemResponse(
                variant.getId(),
                product.getSlug(),
                product.getName(),
                variant.getName(),
                variant.getSku(),
                imageUrl,
                variant.getPrice(),
                item.getQuantity(),
                lineTotal,
                availableQuantity(variant));
    }
}
