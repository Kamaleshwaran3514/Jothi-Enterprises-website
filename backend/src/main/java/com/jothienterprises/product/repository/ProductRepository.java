package com.jothienterprises.product.repository;

import com.jothienterprises.product.entity.Product;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    Optional<Product> findBySlug(String slug);

    List<Product> findTop6ByActiveTrueAndFeaturedTrueOrderByCreatedAtDesc();

    List<Product> findTop6ByActiveTrueAndNewArrivalTrueOrderByCreatedAtDesc();

    boolean existsByCategoryId(Long categoryId);

    long countByCategoryId(Long categoryId);
}
