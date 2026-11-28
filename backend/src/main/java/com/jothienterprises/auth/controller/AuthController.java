package com.jothienterprises.auth.controller;

import com.jothienterprises.auth.dto.AuthResponse;
import com.jothienterprises.auth.dto.FirebaseLoginRequest;
import com.jothienterprises.auth.dto.RefreshRequest;
import com.jothienterprises.auth.service.AuthService;
import com.jothienterprises.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** One Google sign-in endpoint for both customers and the single configured administrator. */
@Tag(name = "Authentication", description = "Firebase Google sign-in for customers and administrator")
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @Operation(summary = "Exchange a verified Firebase Google ID token for a Jothi session")
    @PostMapping("/google/verify")
    public ApiResponse<AuthResponse> googleVerify(
            @Valid @RequestBody FirebaseLoginRequest request, HttpServletRequest http) {
        return ApiResponse.ok("Signed in", authService.googleLogin(
                request.idToken(), http.getRemoteAddr(), http.getHeader("User-Agent")));
    }

    @Operation(summary = "Rotate the refresh token")
    @PostMapping("/refresh")
    public ApiResponse<AuthResponse> refresh(@Valid @RequestBody RefreshRequest request) {
        return ApiResponse.ok("Session refreshed", authService.refresh(request));
    }

    @Operation(summary = "Revoke the current refresh token")
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(@RequestBody(required = false) RefreshRequest request) {
        authService.logout(request == null ? null : request.refreshToken());
        return ResponseEntity.ok(ApiResponse.ok("Signed out", null));
    }

    @Operation(summary = "Return the authenticated principal")
    @GetMapping("/me")
    public ApiResponse<Object> me(java.security.Principal principal) {
        return ApiResponse.ok(java.util.Map.of("email", principal == null ? "" : principal.getName()));
    }
}
