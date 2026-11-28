package com.jothienterprises.user.repository;

import com.jothienterprises.user.entity.User;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    Optional<User> findByFirebaseUid(String firebaseUid);

    boolean existsByEmail(String email);

    java.util.Optional<User> findByPhone(String phone);

    boolean existsByPhone(String phone);

    @Query("select u from User u join u.roles r where r.name in ('ROLE_ADMIN', 'ROLE_SUPER_ADMIN')")
    Page<User> findAdmins(Pageable pageable);
}
