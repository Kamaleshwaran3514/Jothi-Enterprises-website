package com.jothienterprises.address.service;

import com.jothienterprises.address.dto.AddressRequest;
import com.jothienterprises.address.dto.AddressResponse;
import com.jothienterprises.address.entity.Address;
import com.jothienterprises.address.repository.AddressRepository;
import com.jothienterprises.exception.ResourceNotFoundException;
import com.jothienterprises.user.entity.User;
import com.jothienterprises.user.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AddressService {

    private final AddressRepository addressRepository;
    private final UserRepository userRepository;

    public AddressService(AddressRepository addressRepository, UserRepository userRepository) {
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
    }

    public List<AddressResponse> list(String email) {
        User user = findUser(email);
        return addressRepository.findAllByUserIdOrderByDefaultAddressDescIdAsc(user.getId())
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public AddressResponse create(String email, AddressRequest request) {
        User user = findUser(email);
        if (request.defaultAddress() || addressRepository.findByUserIdAndDefaultAddressTrue(user.getId()).isEmpty()) {
            clearDefaults(user.getId());
        }
        Address address = new Address();
        address.setUser(user);
        address.apply(request.label(), request.recipientName(), request.phone(), request.line1(),
                request.line2(), request.landmark(), request.city(), request.state(),
                request.postalCode(), request.country());
        address.setDefaultAddress(request.defaultAddress()
                || addressRepository.findByUserIdAndDefaultAddressTrue(user.getId()).isEmpty());
        return toResponse(addressRepository.save(address));
    }

    @Transactional
    public AddressResponse update(String email, Long addressId, AddressRequest request) {
        User user = findUser(email);
        Address address = addressRepository.findByUserIdAndId(user.getId(), addressId)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));
        if (request.defaultAddress()) {
            clearDefaults(user.getId());
        }
        address.apply(request.label(), request.recipientName(), request.phone(), request.line1(),
                request.line2(), request.landmark(), request.city(), request.state(),
                request.postalCode(), request.country());
        address.setDefaultAddress(request.defaultAddress() || address.isDefaultAddress());
        return toResponse(addressRepository.save(address));
    }

    @Transactional
    public void delete(String email, Long addressId) {
        User user = findUser(email);
        Address address = addressRepository.findByUserIdAndId(user.getId(), addressId)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));
        addressRepository.delete(address);
    }

    /** Used by checkout when no explicit address was selected. */
    public AddressResponse defaultOrFirst(String email) {
        User user = findUser(email);
        return addressRepository.findByUserIdAndDefaultAddressTrue(user.getId())
                .or(() -> addressRepository.findAllByUserIdOrderByDefaultAddressDescIdAsc(user.getId()).stream().findFirst())
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Add a delivery address before checkout"));
    }

    public AddressResponse getForCheckout(String email, Long addressId) {
        if (addressId == null) {
            return defaultOrFirst(email);
        }
        User user = findUser(email);
        return addressRepository.findByUserIdAndId(user.getId(), addressId)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));
    }

    private void clearDefaults(Long userId) {
        addressRepository.findByUserIdAndDefaultAddressTrue(userId)
                .ifPresent(address -> {
                    address.setDefaultAddress(false);
                    addressRepository.save(address);
                });
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found"));
    }

    private AddressResponse toResponse(Address address) {
        return new AddressResponse(
                address.getId(), address.getLabel(), address.getRecipientName(), address.getPhone(),
                address.getLine1(), address.getLine2(), address.getLandmark(), address.getCity(),
                address.getState(), address.getPostalCode(), address.getCountry(), address.isDefaultAddress());
    }
}
