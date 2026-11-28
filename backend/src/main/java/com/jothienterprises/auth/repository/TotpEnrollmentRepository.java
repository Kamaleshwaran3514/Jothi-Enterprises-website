package com.jothienterprises.auth.repository;

import com.jothienterprises.auth.entity.TotpEnrollment;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TotpEnrollmentRepository extends JpaRepository<TotpEnrollment, Long> {

    Optional<TotpEnrollment> findTopByUserIdOrderByCreatedAtDesc(Long userId);

    void deleteAllByUserId(Long userId);
}
