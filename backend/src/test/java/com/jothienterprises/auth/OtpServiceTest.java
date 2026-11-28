package com.jothienterprises.auth;

import com.jothienterprises.auth.config.AuthProperties;
import com.jothienterprises.auth.entity.OtpVerification;
import com.jothienterprises.auth.repository.OtpVerificationRepository;
import com.jothienterprises.auth.service.OtpService;
import com.jothienterprises.auth.service.RateLimiter;
import com.jothienterprises.auth.sms.SmsDeliveryException;
import com.jothienterprises.auth.sms.SmsGateway;
import com.jothienterprises.exception.TooManyRequestsException;
import com.jothienterprises.exception.UnauthorizedException;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class OtpServiceTest {

    @Mock private OtpVerificationRepository repository;
    @Mock private SmsGateway smsGateway;
    @Mock private com.jothienterprises.auth.email.EmailOtpService emailOtpService;

    private final PasswordEncoder encoder = new BCryptPasswordEncoder();
    private AuthProperties properties;
    private OtpService service;
    private final AtomicReference<OtpVerification> stored = new AtomicReference<>();
    private final AtomicReference<String> sentOtp = new AtomicReference<>();

    @BeforeEach
    void setUp() {
        properties = new AuthProperties();
        properties.setRateLimitPerWindow(100);
        RateLimiter limiter = new RateLimiter(properties);
        service = new OtpService(repository, encoder, smsGateway, emailOtpService, properties, limiter);

        org.mockito.Mockito.doAnswer(invocation -> {
            sentOtp.set(invocation.getArgument(1));
            return null;
        }).when(smsGateway).sendOtp(anyString(), anyString());
        when(repository.save(any(OtpVerification.class))).thenAnswer(invocation -> {
            OtpVerification value = invocation.getArgument(0);
            stored.set(value);
            return value;
        });
        when(repository.findTopByIdentifierAndPurposeOrderByCreatedAtDesc(anyString(), anyString()))
                .thenAnswer(invocation -> Optional.ofNullable(stored.get()));
        when(repository.findByIdentifierAndPurposeAndConsumedAtIsNull(anyString(), anyString()))
                .thenAnswer(invocation -> stored.get() == null ? List.of() : List.of(stored.get()));
    }

    @Test
    void otpHashedAndNeverReturned() {
        service.issue("LOGIN", "9876543210", "+919876543210", null, null);

        assertThat(sentOtp.get()).matches("\\d{6}");
        assertThat(stored.get().getOtpHash()).isNotEqualTo(sentOtp.get());
        assertThat(encoder.matches(sentOtp.get(), stored.get().getOtpHash())).isTrue();
    }

    @Test
    void correctOtpWorksOnceThenReuseFails() {
        service.issue("LOGIN", "9876543210", "+919876543210", null, null);
        String otp = sentOtp.get();

        service.verify("LOGIN", "9876543210", otp);
        assertThatThrownBy(() -> service.verify("LOGIN", "9876543210", otp))
                .isInstanceOf(UnauthorizedException.class)
                .hasMessageContaining("already been used");
    }

    @Test
    void attemptsAreLimited() {
        service.issue("LOGIN", "9876543210", "+919876543210", null, null);
        String otp = sentOtp.get();
        String wrong = otp.equals("000000") ? "111111" : "000000";

        for (int i = 0; i < properties.getMaxOtpAttempts(); i++) {
            assertThatThrownBy(() -> service.verify("LOGIN", "9876543210", wrong))
                    .isInstanceOf(UnauthorizedException.class);
        }
        assertThatThrownBy(() -> service.verify("LOGIN", "9876543210", otp))
                .isInstanceOf(TooManyRequestsException.class);
    }

    @Test
    void resendCooldownEnforced() {
        service.issue("LOGIN", "9876543210", "+919876543210", null, null);
        assertThatThrownBy(() -> service.issue("LOGIN", "9876543210", "+919876543210", null, null))
                .isInstanceOf(TooManyRequestsException.class);
    }

    @Test
    void smsFailurePreventsOtpPersistence() {
        doThrow(new SmsDeliveryException("provider down"))
                .when(smsGateway).sendOtp(anyString(), anyString());

        assertThatThrownBy(() -> service.issue("LOGIN", "9876543210", "+919876543210", null, null))
                .isInstanceOf(SmsDeliveryException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void newOtpInvalidatesPreviousOne() {
        service.issue("LOGIN", "9876543210", "+919876543210", null, null);
        String firstHash = stored.get().getOtpHash();
        stored.get().setCreatedAt(java.time.LocalDateTime.now(java.time.ZoneOffset.UTC).minusMinutes(2));

        service.issue("LOGIN", "9876543210", "+919876543210", null, null);

        assertThat(stored.get().getOtpHash()).isNotEqualTo(firstHash);
        verify(repository, times(2)).save(any(OtpVerification.class));
    }
}
