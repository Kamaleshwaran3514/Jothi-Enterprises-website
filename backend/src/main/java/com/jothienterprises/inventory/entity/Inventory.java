package com.jothienterprises.inventory.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "inventory")
public class Inventory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "variant_id", nullable = false, unique = true)
    private com.jothienterprises.product.entity.ProductVariant variant;

    @Column(name = "quantity_available", nullable = false)
    private int quantityAvailable;

    @Column(name = "quantity_reserved", nullable = false)
    private int quantityReserved;

    @Column(name = "low_stock_threshold", nullable = false)
    private int lowStockThreshold = 10;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    protected Inventory() {
        // JPA
    }

    public Inventory(int quantityAvailable) {
        this.quantityAvailable = quantityAvailable;
    }

    @PrePersist
    @PreUpdate
    protected void touch() {
        updatedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public Long getId() { return id; }
    public com.jothienterprises.product.entity.ProductVariant getVariant() { return variant; }
    public void setVariant(com.jothienterprises.product.entity.ProductVariant variant) { this.variant = variant; }
    public int getQuantityAvailable() { return quantityAvailable; }
    public void setQuantityAvailable(int quantityAvailable) { this.quantityAvailable = quantityAvailable; }
    public int getQuantityReserved() { return quantityReserved; }
    public void setQuantityReserved(int quantityReserved) { this.quantityReserved = quantityReserved; }
    public int getLowStockThreshold() { return lowStockThreshold; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    /** Stock that can still be sold. Reservation/fulfilment arrives in Phase 4. */
    public int getAvailableToPromise() {
        return Math.max(0, quantityAvailable - quantityReserved);
    }
}
