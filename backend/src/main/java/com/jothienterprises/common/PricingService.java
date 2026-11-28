package com.jothienterprises.common;

import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** Server-side money calculations. Never trust client-computed totals. */
@Service
public class PricingService {

    private final BigDecimal freeDeliveryThreshold;
    private final BigDecimal deliveryCharge;
    private final BigDecimal taxRate;

    public PricingService(
            @Value("${app.checkout.free-delivery-threshold:499}") BigDecimal freeDeliveryThreshold,
            @Value("${app.checkout.delivery-charge:49}") BigDecimal deliveryCharge,
            @Value("${app.checkout.tax-rate:0.18}") BigDecimal taxRate) {
        this.freeDeliveryThreshold = freeDeliveryThreshold;
        this.deliveryCharge = deliveryCharge;
        this.taxRate = taxRate;
    }

    public Totals totals(BigDecimal subtotal, BigDecimal discount) {
        BigDecimal safeDiscount = discount == null ? BigDecimal.ZERO : discount.min(subtotal);
        BigDecimal taxable = subtotal.subtract(safeDiscount);
        BigDecimal delivery = deliveryChargeFor(taxable);
        BigDecimal tax = taxable.multiply(taxRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = taxable.add(delivery).add(tax).setScale(2, RoundingMode.HALF_UP);
        return new Totals(safeDiscount, delivery, tax, total);
    }

    public BigDecimal deliveryChargeFor(BigDecimal payableAmount) {
        if (payableAmount.compareTo(BigDecimal.ZERO) <= 0
                || payableAmount.compareTo(freeDeliveryThreshold) >= 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return deliveryCharge.setScale(2);
    }

    public record Totals(BigDecimal discount, BigDecimal deliveryCharge, BigDecimal tax, BigDecimal total) {
    }
}
