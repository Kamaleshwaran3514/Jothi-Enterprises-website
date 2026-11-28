package com.jothienterprises.order.service;

import com.jothienterprises.address.dto.AddressResponse;
import com.jothienterprises.address.service.AddressService;
import com.jothienterprises.cart.dto.CartResponse;
import com.jothienterprises.cart.service.CartService;
import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.order.dto.CheckoutSummaryResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Phase 3 checkout preview. It computes all money server-side but deliberately does NOT create an
 * order or take payment — Razorpay verification and order placement arrive in Phase 4.
 */
@Service
@Transactional(readOnly = true)
public class CheckoutService {

    private final CartService cartService;
    private final AddressService addressService;

    public CheckoutService(CartService cartService, AddressService addressService) {
        this.cartService = cartService;
        this.addressService = addressService;
    }

    public CheckoutSummaryResponse summary(String email, Long addressId) {
        CartResponse cart = cartService.getCart(email);
        if (cart.items().isEmpty()) {
            throw new BadRequestException("Your cart is empty");
        }
        AddressResponse address = addressService.getForCheckout(email, addressId);
        return new CheckoutSummaryResponse(
                cart.items(),
                address,
                cart.subtotal(),
                cart.discount(),
                cart.deliveryCharge(),
                cart.tax(),
                cart.total(),
                cart.couponCode(),
                "PAYMENT_INTEGRATION_PHASE_4");
    }
}
