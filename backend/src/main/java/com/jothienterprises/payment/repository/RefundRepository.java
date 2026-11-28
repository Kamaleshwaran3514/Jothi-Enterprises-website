package com.jothienterprises.payment.repository;

import com.jothienterprises.payment.entity.Refund;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RefundRepository extends JpaRepository<Refund, Long> {

    List<Refund> findAllByOrderIdOrderByCreatedAtDesc(Long orderId);
}
