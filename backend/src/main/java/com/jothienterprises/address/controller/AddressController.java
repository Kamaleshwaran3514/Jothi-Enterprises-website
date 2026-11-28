package com.jothienterprises.address.controller;

import com.jothienterprises.address.dto.AddressRequest;
import com.jothienterprises.address.dto.AddressResponse;
import com.jothienterprises.address.service.AddressService;
import com.jothienterprises.common.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Addresses", description = "Delivery addresses for the signed-in customer")
@RestController
@RequestMapping("/api/v1/addresses")
public class AddressController {

    private final AddressService addressService;

    public AddressController(AddressService addressService) {
        this.addressService = addressService;
    }

    @GetMapping
    public ApiResponse<List<AddressResponse>> list(Principal principal) {
        return ApiResponse.ok(addressService.list(principal.getName()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<AddressResponse>> create(
            Principal principal, @Valid @RequestBody AddressRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Address added", addressService.create(principal.getName(), request)));
    }

    @PutMapping("/{id}")
    public ApiResponse<AddressResponse> update(
            Principal principal, @PathVariable Long id, @Valid @RequestBody AddressRequest request) {
        return ApiResponse.ok("Address updated", addressService.update(principal.getName(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(Principal principal, @PathVariable Long id) {
        addressService.delete(principal.getName(), id);
        return ResponseEntity.noContent().build();
    }
}
