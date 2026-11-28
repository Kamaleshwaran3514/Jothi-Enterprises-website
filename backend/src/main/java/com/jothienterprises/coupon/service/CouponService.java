package com.jothienterprises.coupon.service;

import com.jothienterprises.common.PricingService;
import com.jothienterprises.coupon.dto.CouponRequest;
import com.jothienterprises.coupon.dto.CouponResponse;
import com.jothienterprises.coupon.entity.Coupon;
import com.jothienterprises.coupon.repository.CouponRepository;
import com.jothienterprises.exception.BadRequestException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CouponService {

    private final CouponRepository couponRepository;
    private final PricingService pricingService;

    public CouponService(CouponRepository couponRepository, PricingService pricingService) {
        this.couponRepository = couponRepository;
        this.pricingService = pricingService;
    }

    public CouponResponse validate(CouponRequest request, BigDecimal subtotal) {
        String code = normalize(request.code());
        Coupon coupon = couponRepository.findByCode(code)
                .orElseThrow(() -> new BadRequestException("Invalid coupon code"));

        if (!coupon.isValidAt(LocalDateTime.now())) {
            throw new BadRequestException("This coupon is no longer active");
        }
        if (subtotal.compareTo(coupon.getMinOrderAmount()) < 0) {
            throw new BadRequestException("Add items worth more to use this coupon");
        }

        BigDecimal discount = coupon.calculateDiscount(subtotal);
        PricingService.Totals totals = pricingService.totals(subtotal, discount);
        return new CouponResponse(
                coupon.getCode(), coupon.getDescription(), subtotal, discount,
                totals.deliveryCharge(), totals.tax(), totals.total(), true);
    }

    public BigDecimal discountFor(String code, BigDecimal subtotal) {
        if (code == null || code.isBlank()) {
            return BigDecimal.ZERO.setScale(2);
        }
        return couponRepository.findByCode(normalize(code))
                .filter(coupon -> coupon.isValidAt(LocalDateTime.now()))
                .filter(coupon -> subtotal.compareTo(coupon.getMinOrderAmount()) >= 0)
                .map(coupon -> coupon.calculateDiscount(subtotal))
                .orElse(BigDecimal.ZERO.setScale(2));
    }

    public String normalize(String code) {
        return code == null ? "" : code.trim().toUpperCase();
    }
}
