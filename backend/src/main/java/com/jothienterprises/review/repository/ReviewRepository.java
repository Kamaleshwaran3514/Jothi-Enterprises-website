package com.jothienterprises.review.repository;

import com.jothienterprises.review.entity.Review;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    List<Review> findByProductIdAndApprovedTrue(Long productId);

    List<Review> findByProductIdInAndApprovedTrue(List<Long> productIds);
}
