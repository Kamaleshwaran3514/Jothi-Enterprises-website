package com.jothienterprises.auth.repository;

import com.jothienterprises.auth.entity.MagicLink;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MagicLinkRepository extends JpaRepository<MagicLink, Long> {

    Optional<MagicLink> findByTokenHash(String tokenHash);

    void deleteAllByUserId(Long userId);
}
