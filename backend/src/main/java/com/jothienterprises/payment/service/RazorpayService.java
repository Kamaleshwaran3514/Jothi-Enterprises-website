package com.jothienterprises.payment.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jothienterprises.config.RazorpayProperties;
import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.exception.UnauthorizedException;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Service;

/** Real Razorpay integration. No credentials means no provider order and no claimed success. */
@Service
public class RazorpayService {

    private static final String ORDERS_URL = "https://api.razorpay.com/v1/orders";
    private static final String REFUNDS_URL = "https://api.razorpay.com/v1/refunds";

    private final RazorpayProperties properties;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newHttpClient();

    public RazorpayService(RazorpayProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    /** Returns the provider order id, or null when Razorpay is not configured. */
    public String createOrder(BigDecimal amount, String receipt) {
        if (!properties.hasCredentials()) {
            return null;
        }
        long amountInPaise = amount.multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP)
                .longValue();
        try {
            String payload = objectMapper.writeValueAsString(Map.of(
                    "amount", amountInPaise,
                    "currency", properties.getCurrency(),
                    "receipt", receipt,
                    "notes", Map.of("business", "Jothi Enterprises")));

            HttpRequest request = HttpRequest.newBuilder(URI.create(ORDERS_URL))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Basic " + Base64.getEncoder().encodeToString(
                            (properties.getKeyId() + ":" + properties.getKeySecret())
                                    .getBytes(StandardCharsets.UTF_8)))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new BadRequestException("Payment provider rejected order creation");
            }
            JsonNode body = objectMapper.readTree(response.body());
            JsonNode id = body.get("id");
            if (id == null || id.asText().isBlank()) {
                throw new BadRequestException("Payment provider returned an invalid order");
            }
            return id.asText();
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while contacting payment provider", ex);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not contact payment provider", ex);
        }
    }

    /** Calls Razorpay's refund API. Never marks a refund processed unless the provider accepted it. */
    public String refundPayment(String providerPaymentId, BigDecimal amount) {
        if (!properties.hasCredentials()) {
            throw new BadRequestException("Razorpay is not configured");
        }
        if (providerPaymentId == null || providerPaymentId.isBlank()) {
            throw new BadRequestException("No provider payment is linked to this order");
        }
        long amountInPaise = amount.multiply(BigDecimal.valueOf(100))
                .setScale(0, RoundingMode.HALF_UP)
                .longValue();
        try {
            String payload = objectMapper.writeValueAsString(Map.of(
                    "payment_id", providerPaymentId,
                    "amount", amountInPaise,
                    "notes", Map.of("reason", "Jothi Enterprises refund")));
            HttpRequest request = HttpRequest.newBuilder(URI.create(REFUNDS_URL))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Basic " + Base64.getEncoder().encodeToString(
                            (properties.getKeyId() + ":" + properties.getKeySecret())
                                    .getBytes(StandardCharsets.UTF_8)))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();
            HttpResponse<String> response = httpClient.send(
                    request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new BadRequestException("Payment provider rejected the refund request");
            }
            JsonNode body = objectMapper.readTree(response.body());
            JsonNode id = body.get("id");
            if (id == null || id.asText().isBlank()) {
                throw new BadRequestException("Payment provider returned an invalid refund");
            }
            return id.asText();
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while contacting payment provider", ex);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not contact payment provider", ex);
        }
    }

    public void verifyPaymentSignature(String orderId, String paymentId, String signature) {
        if (!properties.hasCredentials()) {
            throw new BadRequestException("Razorpay is not configured");
        }
        String expected = hmacSha256(orderId + "|" + paymentId, properties.getKeySecret());
        if (!constantTimeEquals(expected, signature)) {
            throw new UnauthorizedException("Invalid payment signature");
        }
    }

    public void verifyWebhookSignature(String rawPayload, String signature) {
        if (properties.getWebhookSecret() == null || properties.getWebhookSecret().isBlank()) {
            throw new UnauthorizedException("Webhook secret is not configured");
        }
        String expected = hmacSha256(rawPayload, properties.getWebhookSecret());
        if (!constantTimeEquals(expected, signature)) {
            throw new UnauthorizedException("Invalid webhook signature");
        }
    }

    /** Deterministic HMAC used by Razorpay for order/payment and webhook signatures. */
    public static String hmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("Could not compute signature", ex);
        }
    }

    private boolean constantTimeEquals(String expected, String actual) {
        if (expected == null || actual == null) {
            return false;
        }
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                actual.getBytes(StandardCharsets.UTF_8));
    }
}
