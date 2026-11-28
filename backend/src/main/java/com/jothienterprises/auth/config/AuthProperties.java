package com.jothienterprises.auth.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "auth")
public class AuthProperties {

    private int otpExpirySeconds = 300;
    private int maxOtpAttempts = 5;
    private int resendCooldownSeconds = 60;
    private int refreshTokenDays = 7;
    private int rateLimitPerWindow = 5;
    private int rateLimitWindowSeconds = 300;

    public int getOtpExpirySeconds() { return otpExpirySeconds; }
    public void setOtpExpirySeconds(int otpExpirySeconds) { this.otpExpirySeconds = otpExpirySeconds; }
    public int getMaxOtpAttempts() { return maxOtpAttempts; }
    public void setMaxOtpAttempts(int maxOtpAttempts) { this.maxOtpAttempts = maxOtpAttempts; }
    public int getResendCooldownSeconds() { return resendCooldownSeconds; }
    public void setResendCooldownSeconds(int resendCooldownSeconds) { this.resendCooldownSeconds = resendCooldownSeconds; }
    public int getRefreshTokenDays() { return refreshTokenDays; }
    public void setRefreshTokenDays(int refreshTokenDays) { this.refreshTokenDays = refreshTokenDays; }
    public int getRateLimitPerWindow() { return rateLimitPerWindow; }
    public void setRateLimitPerWindow(int rateLimitPerWindow) { this.rateLimitPerWindow = rateLimitPerWindow; }
    public int getRateLimitWindowSeconds() { return rateLimitWindowSeconds; }
    public void setRateLimitWindowSeconds(int rateLimitWindowSeconds) { this.rateLimitWindowSeconds = rateLimitWindowSeconds; }
}
