package com.jothienterprises.auth;

import com.jothienterprises.auth.totp.Base32;
import com.jothienterprises.auth.totp.TotpService;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class TotpServiceTest {

    private final TotpService service = new TotpService();

    @Test
    void matchesRfc6238TestVectors() {
        String secret = Base32.encode("12345678901234567890".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        // RFC 6238 vectors are 8-digit; this implementation uses the standard 6-digit truncation.
        assertThat(service.generateCode(secret, 59)).isEqualTo("287082");
        assertThat(service.generateCode(secret, 1_111_111_109L)).isEqualTo("081804");
        assertThat(service.generateCode(secret, 1_111_111_111L)).isEqualTo("050471");
    }

    @Test
    void verifiesWithClockDriftWindow() {
        String secret = Base32.encode("12345678901234567890".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        long now = System.currentTimeMillis() / 1000;
        String code = service.generateCode(secret, now + 30);
        assertThat(service.verify(secret, code)).isTrue();
        assertThat(service.verify(secret, "000000")).isFalse();
        assertThat(service.verify(secret, "abcdef")).isFalse();
    }

    @Test
    void encodesAndDecodesBase32() {
        byte[] value = "Jothi Enterprises".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        assertThat(Base32.decode(Base32.encode(value))).isEqualTo(value);
        assertThat(Base32.otpAuthUri("user@example.com", "ABCD")).contains("otpauth://totp/").contains("secret=ABCD");
    }
}
