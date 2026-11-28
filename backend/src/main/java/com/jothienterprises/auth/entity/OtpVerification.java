package com.jothienterprises.auth.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "otp_verifications")
public class OtpVerification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String purpose;

    @Column(nullable = false, length = 20)
    private String identifier;

    @Column(name = "full_name", length = 120)
    private String fullName;

    @Column(length = 190)
    private String email;

    @Column(name = "otp_hash", nullable = false, length = 255)
    private String otpHash;

    @Column(nullable = false)
    private int attempts;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "consumed_at")
    private LocalDateTime consumedAt;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    protected OtpVerification() {
        // JPA
    }

    public OtpVerification(String purpose, String identifier, String fullName, String email,
                           String otpHash, LocalDateTime expiresAt) {
        this.purpose = purpose;
        this.identifier = identifier;
        this.fullName = fullName;
        this.email = email;
        this.otpHash = otpHash;
        this.expiresAt = expiresAt;
        this.attempts = 0;
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now(ZoneOffset.UTC);
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public Long getId() { return id; }
    public String getPurpose() { return purpose; }
    public String getIdentifier() { return identifier; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getOtpHash() { return otpHash; }
    public int getAttempts() { return attempts; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
    public LocalDateTime getConsumedAt() { return consumedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public void incrementAttempts() { this.attempts++; }

    public void consume() {
        this.consumedAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public boolean isConsumed() { return consumedAt != null; }

    public boolean isExpired() { return LocalDateTime.now(ZoneOffset.UTC).isAfter(expiresAt); }
}
