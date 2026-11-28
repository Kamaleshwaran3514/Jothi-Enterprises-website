package com.jothienterprises.auth.repository;

import com.jothienterprises.auth.entity.OtpVerification;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OtpVerificationRepository extends JpaRepository<OtpVerification, Long> {

    Optional<OtpVerification> findTopByIdentifierAndPurposeOrderByCreatedAtDesc(String identifier, String purpose);

    List<OtpVerification> findByIdentifierAndPurposeAndConsumedAtIsNull(String identifier, String purpose);
}
