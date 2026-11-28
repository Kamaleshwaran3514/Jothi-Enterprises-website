package com.jothienterprises.auth.sms;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Clearly separated development provider. It does NOT send an SMS. The OTP is written only to a
 * local gitignored file so developers can test without a real gateway. Never enabled in production.
 */
@Component
public class DevLoggingSmsProvider implements SmsProvider {

    private static final Logger log = LoggerFactory.getLogger(DevLoggingSmsProvider.class);

    private final SmsProperties properties;

    public DevLoggingSmsProvider(SmsProperties properties) {
        this.properties = properties;
    }

    @Override
    public String name() {
        return "dev";
    }

    @Override
    public void sendOtp(String mobileE164, String otp) {
        try {
            Path file = Path.of(properties.getDevOtpFile());
            if (file.getParent() != null) {
                Files.createDirectories(file.getParent());
            }
            String line = Instant.now() + " " + mask(mobileE164) + " OTP=" + otp + System.lineSeparator();
            Files.writeString(file, line, StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
            log.warn("DEV SMS mode: no SMS was sent. OTP written to local file {}", file.toAbsolutePath());
        } catch (IOException ex) {
            throw new SmsDeliveryException("Could not record development OTP", ex);
        }
    }

    private String mask(String mobile) {
        return mobile == null || mobile.length() < 4 ? "***" : "***" + mobile.substring(mobile.length() - 4);
    }
}
