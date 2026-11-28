package com.jothienterprises.inventory.service;

import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.inventory.entity.Inventory;
import com.jothienterprises.inventory.entity.InventoryTransaction;
import com.jothienterprises.inventory.repository.InventoryRepository;
import com.jothienterprises.inventory.repository.InventoryTransactionRepository;
import com.jothienterprises.product.repository.ProductVariantRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Stock movements for orders. Every change is recorded in inventory_transactions. */
@Service
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final ProductVariantRepository variantRepository;

    public InventoryService(InventoryRepository inventoryRepository,
                            InventoryTransactionRepository transactionRepository,
                            ProductVariantRepository variantRepository) {
        this.inventoryRepository = inventoryRepository;
        this.transactionRepository = transactionRepository;
        this.variantRepository = variantRepository;
    }

    @Transactional
    public void reserve(Long variantId, int quantity, Long orderId) {
        Inventory inventory = requireInventory(variantId);
        if (inventory.getAvailableToPromise() < quantity) {
            throw new BadRequestException("Insufficient stock for one of your items");
        }
        inventory.setQuantityReserved(inventory.getQuantityReserved() + quantity);
        inventoryRepository.save(inventory);
        record(inventory, "RESERVE", quantity, orderId);
    }

    @Transactional
    public void release(Long variantId, int quantity, Long orderId) {
        Inventory inventory = requireInventory(variantId);
        int released = Math.min(quantity, inventory.getQuantityReserved());
        inventory.setQuantityReserved(inventory.getQuantityReserved() - released);
        inventoryRepository.save(inventory);
        record(inventory, "RELEASE", -released, orderId);
    }

    /** Payment captured: stock leaves the warehouse and the reservation is consumed. */
    @Transactional
    public void deductOnPayment(Long variantId, int quantity, Long orderId) {
        Inventory inventory = requireInventory(variantId);
        inventory.setQuantityAvailable(Math.max(0, inventory.getQuantityAvailable() - quantity));
        inventory.setQuantityReserved(Math.max(0, inventory.getQuantityReserved() - quantity));
        inventoryRepository.save(inventory);
        record(inventory, "PAYMENT_DEDUCT", -quantity, orderId);
    }

    @Transactional
    public void restock(Long variantId, int quantity, Long orderId) {
        Inventory inventory = requireInventory(variantId);
        inventory.setQuantityAvailable(inventory.getQuantityAvailable() + quantity);
        inventoryRepository.save(inventory);
        record(inventory, "REFUND_RESTOCK", quantity, orderId);
    }

    /** Admin stock correction. Positive delta adds stock, negative delta removes it. */
    @Transactional
    public void adminAdjust(Long variantId, int delta, String notes) {
        Inventory inventory = requireInventory(variantId);
        int newValue = Math.max(0, inventory.getQuantityAvailable() + delta);
        inventory.setQuantityAvailable(newValue);
        inventoryRepository.save(inventory);
        transactionRepository.save(new InventoryTransaction(
                inventory.getVariant(),
                delta >= 0 ? "ADMIN_ADD" : "ADMIN_REMOVE",
                delta,
                inventory.getAvailableToPromise(),
                "ADMIN",
                null,
                notes == null ? "Jothi Enterprises admin adjustment" : notes));
    }

    private Inventory requireInventory(Long variantId) {
        return inventoryRepository.findByVariantId(variantId)
                .orElseThrow(() -> new BadRequestException("Stock information is missing for a product"));
    }

    private void record(Inventory inventory, String type, int change, Long orderId) {
        transactionRepository.save(new InventoryTransaction(
                inventory.getVariant(),
                type,
                change,
                inventory.getAvailableToPromise(),
                "ORDER",
                orderId,
                "Jothi Enterprises order " + orderId));
    }
}
