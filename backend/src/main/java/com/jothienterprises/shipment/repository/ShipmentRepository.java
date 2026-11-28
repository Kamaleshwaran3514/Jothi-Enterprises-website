package com.jothienterprises.shipment.repository;

import com.jothienterprises.shipment.entity.Shipment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ShipmentRepository extends JpaRepository<Shipment, Long> {

    List<Shipment> findAllByOrderIdOrderByCreatedAtDesc(Long orderId);
}
