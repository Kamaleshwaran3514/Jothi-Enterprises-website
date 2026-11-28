package com.jothienterprises.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Razorpay configuration. All secrets come from environment variables. */
@ConfigurationProperties(prefix = "razorpay")
public class RazorpayProperties {

    /** False by default: never claim a payment integration works without configured keys. */
    private boolean enabled;
    private String keyId = "";
    private String keySecret = "";
    private String webhookSecret = "";
    private String currency = "INR";

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public String getKeyId() { return keyId; }
    public void setKeyId(String keyId) { this.keyId = keyId; }
    public String getKeySecret() { return keySecret; }
    public void setKeySecret(String keySecret) { this.keySecret = keySecret; }
    public String getWebhookSecret() { return webhookSecret; }
    public void setWebhookSecret(String webhookSecret) { this.webhookSecret = webhookSecret; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }

    public boolean hasCredentials() {
        return enabled && !keyId.isBlank() && !keySecret.isBlank();
    }
}
