package com.jothienterprises.auth.service;

import com.jothienterprises.auth.config.AuthProperties;
import com.jothienterprises.auth.entity.OtpVerification;
import com.jothienterprises.auth.repository.OtpVerificationRepository;
import com.jothienterprises.auth.sms.SmsGateway;
import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.exception.TooManyRequestsException;
import com.jothienterprises.exception.UnauthorizedException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Generates, stores (hashed), sends and verifies OTPs. Never exposes or logs an OTP value. */
@Service
public class OtpService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final OtpVerificationRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final SmsGateway smsGateway;
    private final com.jothienterprises.auth.email.EmailOtpService emailOtpService;
    private final AuthProperties properties;
    private final RateLimiter rateLimiter;

    public OtpService(OtpVerificationRepository repository,
                      PasswordEncoder passwordEncoder,
                      SmsGateway smsGateway,
                      com.jothienterprises.auth.email.EmailOtpService emailOtpService,
                      AuthProperties properties,
                      RateLimiter rateLimiter) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.smsGateway = smsGateway;
        this.emailOtpService = emailOtpService;
        this.properties = properties;
        this.rateLimiter = rateLimiter;
    }

    @Transactional
    public void issue(String purpose, String identifier, String mobileE164, String email, String fullName) {
        rateLimiter.check(purpose + ":" + identifier);

        Optional<OtpVerification> existing = repository
                .findTopByIdentifierAndPurposeOrderByCreatedAtDesc(identifier, purpose);
        if (existing.isPresent()) {
            OtpVerification previous = existing.get();
            LocalDateTime created = previous.getCreatedAt() == null
                    ? LocalDateTime.now(ZoneOffset.UTC) : previous.getCreatedAt();
            long seconds = Duration.between(created, LocalDateTime.now(ZoneOffset.UTC)).getSeconds();
            if (seconds < properties.getResendCooldownSeconds() && !previous.isConsumed()) {
                throw new TooManyRequestsException(
                        "Please wait " + (properties.getResendCooldownSeconds() - seconds)
                                + " seconds before requesting another OTP");
            }
            // Invalidate all earlier OTPs for this identifier/purpose.
            repository.findByIdentifierAndPurposeAndConsumedAtIsNull(identifier, purpose)
                    .forEach(OtpVerification::consume);
        }

        String otp = String.format("%06d", RANDOM.nextInt(1_000_000));
        LocalDateTime expiresAt = LocalDateTime.now(ZoneOffset.UTC)
                .plusSeconds(properties.getOtpExpirySeconds());

        // Send first: if delivery fails, no OTP record is persisted and nothing is reported as sent.
        if (mobileE164 != null && !mobileE164.isBlank()) {
            smsGateway.sendOtp(mobileE164, otp); // primary channel
        }
        if (email != null && !email.isBlank()) {
            emailOtpService.sendOtp(email, otp, purpose); // secondary channel when configured
        }

        repository.save(new OtpVerification(
                purpose, identifier, fullName, email, passwordEncoder.encode(otp), expiresAt));
    }

    @Transactional
    public void verify(String purpose, String mobileLocal, String otp) {
        rateLimiter.check("verify:" + purpose + ":" + mobileLocal);

        OtpVerification verification = repository
                .findTopByIdentifierAndPurposeOrderByCreatedAtDesc(mobileLocal, purpose)
                .orElseThrow(() -> new UnauthorizedException("No OTP was requested for this number"));

        if (verification.isConsumed()) {
            throw new UnauthorizedException("This OTP has already been used");
        }
        if (verification.isExpired()) {
            throw new BadRequestException("OTP has expired. Request a new one.");
        }
        if (verification.getAttempts() >= properties.getMaxOtpAttempts()) {
            verification.consume();
            repository.save(verification);
            throw new TooManyRequestsException("Too many incorrect OTP attempts. Request a new OTP.");
        }
        verification.incrementAttempts();
        repository.save(verification);

        if (!passwordEncoder.matches(otp, verification.getOtpHash())) {
            int remaining = properties.getMaxOtpAttempts() - verification.getAttempts();
            throw new UnauthorizedException("Incorrect OTP. " + Math.max(remaining, 0) + " attempts remaining.");
        }

        verification.consume(); // single use, prevents replay
        repository.save(verification);
    }

    public OtpVerification latest(String purpose, String mobileLocal) {
        return repository.findTopByIdentifierAndPurposeOrderByCreatedAtDesc(mobileLocal, purpose)
                .orElseThrow(() -> new UnauthorizedException("No OTP was requested for this number"));
    }

    public boolean emailDelivered() {
        return emailOtpService.isEnabled();
    }

    public int expiresInSeconds() {
        return properties.getOtpExpirySeconds();
    }

    public int resendAfterSeconds() {
        return properties.getResendCooldownSeconds();
    }
}
