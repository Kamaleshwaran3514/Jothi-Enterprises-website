package com.jothienterprises.address.repository;

import com.jothienterprises.address.entity.Address;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AddressRepository extends JpaRepository<Address, Long> {

    List<Address> findAllByUserIdOrderByDefaultAddressDescIdAsc(Long userId);

    Optional<Address> findByUserIdAndId(Long userId, Long addressId);

    Optional<Address> findByUserIdAndDefaultAddressTrue(Long userId);
}
