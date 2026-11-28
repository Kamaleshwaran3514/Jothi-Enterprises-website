package com.jothienterprises.user.dto;

import java.util.List;

public record ProfileResponse(
        String email,
        String fullName,
        String phone,
        String firebaseUid,
        List<String> roles) {
}
