package com.jothienterprises.auth.email;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "otp.email")
public class EmailOtpProperties {

    private boolean enabled;
    private String from = "no-reply@jothienterprises.example";

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public String getFrom() { return from; }
    public void setFrom(String from) { this.from = from; }
}
