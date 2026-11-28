package com.jothienterprises.user.controller;

import com.jothienterprises.common.ApiResponse;
import com.jothienterprises.user.dto.ProfileResponse;
import com.jothienterprises.user.dto.UpdateProfileRequest;
import com.jothienterprises.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Profile", description = "Jothi Enterprises customer profile")
@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @Operation(summary = "Get the signed-in user's profile")
    @GetMapping("/me")
    public ApiResponse<ProfileResponse> me(
            Principal principal,
            @RequestAttribute(name = "firebaseUid", required = false) String firebaseUid) {
        return ApiResponse.ok(userService.getProfile(identity(firebaseUid, principal)));
    }

    @Operation(summary = "Get the signed-in user's profile (alias)")
    @GetMapping("/me/profile")
    public ApiResponse<ProfileResponse> profile(
            Principal principal,
            @RequestAttribute(name = "firebaseUid", required = false) String firebaseUid) {
        return me(principal, firebaseUid);
    }

    @Operation(summary = "Update the signed-in user's profile")
    @PutMapping("/me")
    public ApiResponse<ProfileResponse> update(
            Principal principal,
            @RequestAttribute(name = "firebaseUid", required = false) String firebaseUid,
            @Valid @RequestBody UpdateProfileRequest request) {
        return ApiResponse.ok("Profile updated",
                userService.updateProfile(identity(firebaseUid, principal), request));
    }

    @Operation(summary = "Create or update the signed-in user's profile")
    @PostMapping("/me/profile")
    public ApiResponse<ProfileResponse> upsert(
            Principal principal,
            @RequestAttribute(name = "firebaseUid", required = false) String firebaseUid,
            @Valid @RequestBody UpdateProfileRequest request) {
        return ApiResponse.ok("Profile saved",
                userService.upsertProfile(identity(firebaseUid, principal), request));
    }

    private String identity(String firebaseUid, Principal principal) {
        return firebaseUid != null && !firebaseUid.isBlank() ? firebaseUid : principal.getName();
    }
}
