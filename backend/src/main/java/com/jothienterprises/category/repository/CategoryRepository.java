package com.jothienterprises.category.repository;

import com.jothienterprises.category.entity.Category;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    Optional<Category> findBySlug(String slug);

    List<Category> findAllByActiveTrueOrderBySortOrderAscNameAsc();
}
