package com.jothienterprises.order.repository;

import com.jothienterprises.order.entity.Order;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByOrderNumber(String orderNumber);

    Page<Order> findAllByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    List<Order> findAllByPaymentStatusAndCreatedAtBefore(String paymentStatus, java.time.LocalDateTime cutoff);

    List<Order> findTop5ByOrderByCreatedAtDesc();

    long countByUserId(Long userId);
}
