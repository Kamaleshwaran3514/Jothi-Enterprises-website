package com.jothienterprises.payment;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jothienterprises.config.RazorpayProperties;
import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.exception.UnauthorizedException;
import com.jothienterprises.payment.service.RazorpayService;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class RazorpayServiceTest {

    // Test fixture only — never a real credential, never used outside unit tests.
    private static final String TEST_SECRET = "test_secret_for_unit_tests";
    private static final String EXPECTED =
            "0c0d3ab9a9fb2220f4d9389c6f367bb65c319c4918fac0fccdb7535b7bae01ea";

    private RazorpayService service(boolean enabled, String webhookSecret) {
        RazorpayProperties properties = new RazorpayProperties();
        properties.setEnabled(enabled);
        properties.setKeyId("test_key_id");
        properties.setKeySecret(TEST_SECRET);
        properties.setWebhookSecret(webhookSecret);
        return new RazorpayService(properties, new ObjectMapper());
    }

    @Test
    void hmacMatchesKnownValue() {
        assertThat(RazorpayService.hmacSha256("order_123|pay_456", TEST_SECRET)).isEqualTo(EXPECTED);
    }

    @Test
    void validPaymentSignatureIsAccepted() {
        service(true, "").verifyPaymentSignature("order_123", "pay_456", EXPECTED);
    }

    @Test
    void invalidPaymentSignatureIsRejected() {
        assertThatThrownBy(() -> service(true, "").verifyPaymentSignature("order_123", "pay_456", "bad"))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void verificationIsImpossibleWithoutConfiguration() {
        assertThatThrownBy(() -> service(false, "").verifyPaymentSignature("order_123", "pay_456", EXPECTED))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void validWebhookSignatureIsAcceptedAndInvalidRejected() {
        String payload = "{\"event\":\"payment.captured\"}";
        String signature = RazorpayService.hmacSha256(payload, TEST_SECRET);
        service(true, TEST_SECRET).verifyWebhookSignature(payload, signature);

        assertThatThrownBy(() -> service(true, TEST_SECRET).verifyWebhookSignature(payload, "wrong"))
                .isInstanceOf(UnauthorizedException.class);
    }
}
