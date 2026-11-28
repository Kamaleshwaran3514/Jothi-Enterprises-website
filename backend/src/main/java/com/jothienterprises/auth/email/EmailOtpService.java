package com.jothienterprises.auth.email;

import jakarta.mail.internet.MimeMessage;
import java.util.Arrays;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.env.Environment;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

/** Sends the same OTP by email when configured. SMS remains the primary channel. */
@Service
public class EmailOtpService {

    private static final Logger log = LoggerFactory.getLogger(EmailOtpService.class);

    private final EmailOtpProperties properties;
    private final ObjectProvider<JavaMailSender> mailSender;
    private final Environment environment;

    public EmailOtpService(EmailOtpProperties properties,
                           ObjectProvider<JavaMailSender> mailSender,
                           Environment environment) {
        this.properties = properties;
        this.mailSender = mailSender;
        this.environment = environment;
    }

    public boolean isEnabled() {
        return properties.isEnabled() && mailSender.getIfAvailable() != null;
    }

    public void sendOtp(String email, String otp, String purpose) {
        if (!properties.isEnabled()) {
            return;
        }
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null) {
            throw new IllegalStateException("OTP email is enabled but SMTP is not configured");
        }
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(properties.getFrom());
            helper.setTo(email);
            helper.setSubject("Your Jothi Enterprises verification code");
            helper.setText(
                    "<p>Your Jothi Enterprises one-time password is:</p>"
                            + "<h2 style='letter-spacing:4px'>" + otp + "</h2>"
                            + "<p>It expires in 5 minutes and can be used once. "
                            + "Never share this code with anyone.</p>"
                            + "<p>Jothi Enterprises</p>", true);
            sender.send(message);
        } catch (Exception ex) {
            log.warn("OTP email delivery failed for a verification request", ex);
            throw new IllegalStateException("Could not send OTP email", ex);
        }
    }

    /** Sends an arbitrary HTML message (used for magic links). Fails loudly if email is unavailable. */
    public void sendHtml(String email, String subject, String html) {
        if (!properties.isEnabled()) {
            throw new IllegalStateException("Email delivery is not enabled");
        }
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null) {
            throw new IllegalStateException("SMTP is not configured");
        }
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(properties.getFrom());
            helper.setTo(email);
            helper.setSubject(subject);
            helper.setText(html, true);
            sender.send(message);
        } catch (Exception ex) {
            log.warn("Email delivery failed", ex);
            throw new IllegalStateException("Could not send email", ex);
        }
    }

    public boolean isProduction() {
        return Arrays.asList(environment.getActiveProfiles()).contains("prod")
                || Arrays.asList(environment.getActiveProfiles()).contains("production");
    }
}
