package com.jothienterprises.auth.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Locale;

/** Fixed-length OTP lookup keys for mobile numbers and email addresses. */
public final class OtpIdentifier {

    private OtpIdentifier() { }

    public static String mobile(String localMobile) {
        return MobileNumber.local(localMobile);
    }

    public static String email(String email) {
        if (email == null || email.isBlank()) {
            throw new com.jothienterprises.exception.BadRequestException("Email is required");
        }
        try {
            String normalized = email.trim().toLowerCase(Locale.ROOT);
            String hash = HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(normalized.getBytes(StandardCharsets.UTF_8)));
            return "E" + hash.substring(0, 19);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
