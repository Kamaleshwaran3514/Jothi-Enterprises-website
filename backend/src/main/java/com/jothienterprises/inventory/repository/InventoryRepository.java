package com.jothienterprises.inventory.repository;

import com.jothienterprises.inventory.entity.Inventory;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InventoryRepository extends JpaRepository<Inventory, Long> {

    Optional<Inventory> findByVariantId(Long variantId);

    List<Inventory> findAllByVariantProductId(Long productId);

    List<Inventory> findAllByVariantProductIdIn(List<Long> productIds);
}
