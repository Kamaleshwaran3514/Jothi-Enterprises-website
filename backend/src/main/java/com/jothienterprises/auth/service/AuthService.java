package com.jothienterprises.auth.service;

import com.jothienterprises.auth.config.AuthProperties;
import com.jothienterprises.auth.dto.AuthResponse;
import com.jothienterprises.auth.dto.EmailLoginRequest;
import com.jothienterprises.auth.dto.MagicLinkRequest;
import com.jothienterprises.auth.dto.MagicLinkSentResponse;
import com.jothienterprises.auth.dto.MagicLinkVerifyRequest;
import com.jothienterprises.auth.dto.TotpEnrollRequest;
import com.jothienterprises.auth.dto.TotpEnrollResponse;
import com.jothienterprises.auth.dto.TotpVerifyRequest;
import com.jothienterprises.auth.dto.EmailVerifyRequest;
import com.jothienterprises.auth.firebase.FirebaseTokenVerifier;
import com.jothienterprises.auth.dto.OtpSentResponse;
import com.jothienterprises.auth.dto.RefreshRequest;
import com.jothienterprises.auth.dto.ResendOtpRequest;
import com.jothienterprises.auth.dto.SendOtpRequest;
import com.jothienterprises.auth.dto.VerifyOtpRequest;
import com.jothienterprises.auth.entity.MagicLink;
import com.jothienterprises.auth.entity.OtpVerification;
import com.jothienterprises.auth.entity.TotpEnrollment;
import com.jothienterprises.auth.email.EmailOtpService;
import com.jothienterprises.auth.repository.MagicLinkRepository;
import com.jothienterprises.auth.repository.TotpEnrollmentRepository;
import com.jothienterprises.auth.sms.SmsProperties;
import com.jothienterprises.auth.totp.Base32;
import com.jothienterprises.auth.totp.TotpEncryption;
import com.jothienterprises.auth.totp.TotpService;
import com.jothienterprises.auth.util.MobileNumber;
import com.jothienterprises.auth.util.OtpIdentifier;
import com.jothienterprises.config.JwtProperties;
import com.jothienterprises.exception.BadRequestException;
import com.jothienterprises.exception.UnauthorizedException;
import com.google.firebase.auth.FirebaseToken;
import com.jothienterprises.security.JwtService;
import com.jothienterprises.user.entity.Role;
import com.jothienterprises.user.entity.User;
import com.jothienterprises.user.repository.RoleRepository;
import com.jothienterprises.user.repository.UserRepository;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** OTP-only authentication. SMS is primary; email is a secondary channel when configured. */
@Service
public class AuthService {

    private static final String PURPOSE_REGISTER = "REGISTER";
    private static final String PURPOSE_LOGIN = "LOGIN";
    private static final String PURPOSE_EMAIL_LOGIN = "EMAIL_LOGIN";
    private static final String PURPOSE_ADMIN = "ADMIN";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final OtpService otpService;
    private final RefreshTokenService refreshTokenService;
    private final AuthAuditService audit;
    private final AuthProperties authProperties;
    private final JwtProperties jwtProperties;
    private final SmsProperties smsProperties;
    private final TotpEnrollmentRepository totpRepository;
    private final MagicLinkRepository magicLinkRepository;
    private final TotpService totpService;
    private final TotpEncryption totpEncryption;

    @Value("${app.admin.google-email:}")
    private String adminGoogleEmail;

    @Value("${JOTHI_SUPER_ADMIN:false}")
    private boolean superAdmin;
    private final EmailOtpService emailOtpService;
    private final RateLimiter rateLimiter;
    private final FirebaseTokenVerifier firebaseTokenVerifier;

    @Value("${app.public-app-url:http://localhost:4200}")
    private String publicAppUrl;

    public AuthService(UserRepository userRepository,
                       RoleRepository roleRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       OtpService otpService,
                       RefreshTokenService refreshTokenService,
                       AuthAuditService audit,
                       AuthProperties authProperties,
                       JwtProperties jwtProperties,
                       SmsProperties smsProperties,
                       TotpEnrollmentRepository totpRepository,
                       MagicLinkRepository magicLinkRepository,
                       TotpService totpService,
                       TotpEncryption totpEncryption,
                       EmailOtpService emailOtpService,
                       RateLimiter rateLimiter,
                       FirebaseTokenVerifier firebaseTokenVerifier) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.otpService = otpService;
        this.refreshTokenService = refreshTokenService;
        this.audit = audit;
        this.authProperties = authProperties;
        this.jwtProperties = jwtProperties;
        this.smsProperties = smsProperties;
        this.totpRepository = totpRepository;
        this.magicLinkRepository = magicLinkRepository;
        this.totpService = totpService;
        this.totpEncryption = totpEncryption;
        this.emailOtpService = emailOtpService;
        this.rateLimiter = rateLimiter;
        this.firebaseTokenVerifier = firebaseTokenVerifier;
    }

    // ---------- Firebase Authentication ----------
    /**
     * Exchanges a verified Firebase ID token for a Jothi Enterprises session. Firebase is only an
     * identity provider: the token is always verified server-side, never trusted from the browser.
     * New accounts are always ROLE_CUSTOMER; admin access requires an already provisioned admin
     * whose email or phone matches the Firebase identity.
     */
    @Transactional
    public AuthResponse firebaseLogin(String idToken, String ip, String userAgent) {
        FirebaseToken token = firebaseTokenVerifier.verify(idToken);
        String uid = token.getUid();
        if (uid == null || uid.isBlank()) {
            throw new UnauthorizedException("Invalid Firebase identity");
        }
        rateLimiter.check("firebase:" + uid);

        String email = normaliseEmail(token.getEmail());
        String phone = null;
        Object phoneClaim = token.getClaims().get("phone_number");
        if (phoneClaim != null && !phoneClaim.toString().isBlank()) {
            try {
                phone = MobileNumber.local(phoneClaim.toString());
            } catch (BadRequestException ignored) {
                phone = null; // Non-Indian Firebase phone numbers are not supported locally.
            }
        }

        // A Firebase UID is the canonical identity. Legacy accounts are linked only when the
        // identity provider has actually verified the matching email or phone number.
        User user = userRepository.findByFirebaseUid(uid).orElse(null);
        boolean emailVerified = Boolean.TRUE.equals(token.getClaims().get("email_verified"));
        User byVerifiedEmail = (user == null && email != null && emailVerified)
                ? userRepository.findByEmail(email).orElse(null) : null;
        User byVerifiedPhone = (user == null && phone != null)
                ? userRepository.findByPhone(phone).orElse(null) : null;
        if (byVerifiedEmail != null && byVerifiedEmail.getFirebaseUid() != null) byVerifiedEmail = null;
        if (byVerifiedPhone != null && byVerifiedPhone.getFirebaseUid() != null) byVerifiedPhone = null;

        if (user == null) {
            if (byVerifiedEmail != null && byVerifiedPhone != null
                    && !byVerifiedEmail.getId().equals(byVerifiedPhone.getId())) {
                throw new BadRequestException(
                        "This Google account and phone number belong to different accounts. "
                                + "Sign in to each and link them explicitly before continuing.");
            }
            user = byVerifiedEmail != null ? byVerifiedEmail : byVerifiedPhone;
        }

        if (user == null) {
            if (email == null && phone == null) {
                throw new BadRequestException("Firebase account must have an email or an Indian mobile number");
            }
            String newEmail = email != null ? email : phone + "@jothienterprises.local";
            if (userRepository.existsByEmail(newEmail)) {
                throw new BadRequestException("An account with this email already exists. Sign in with OTP to link it.");
            }
            String name = token.getName() == null || token.getName().isBlank()
                    ? "Jothi Customer" : token.getName().trim();
            user = new User(name, newEmail, passwordEncoder.encode(UUID.randomUUID().toString()));
            user.setEnabled(true);
            if (phone != null) {
                user.setPhone(phone);
            }
            user.getRoles().add(roleRepository.findByName("ROLE_CUSTOMER")
                    .orElseThrow(() -> new IllegalStateException("ROLE_CUSTOMER is missing")));
            user = userRepository.save(user);
        }

        if (user.getFirebaseUid() == null) {
            user.setFirebaseUid(uid);
            user = userRepository.save(user);
        }
        requireActive(user);
        audit.record(OtpIdentifier.email(user.getEmail()), "FIREBASE_LOGIN", true, ip, userAgent);
        return toResponse(user);
    }

    /**
     * Admin-only Firebase exchange. The verified Google email must match the operator-configured
     * allowlist, and the mapped account must already hold an admin role. Authorization is enforced
     * here on the server; the browser is never trusted for this decision.
     */
    @Transactional
    public AuthResponse adminFirebaseLogin(String idToken, String ip, String userAgent) {
        FirebaseToken token = firebaseTokenVerifier.verify(idToken);
        String uid = token.getUid();
        if (uid == null || uid.isBlank()) {
            throw new UnauthorizedException("Invalid Firebase identity");
        }
        String email = normaliseEmail(token.getEmail());
        String allowed = adminGoogleEmail == null ? null : adminGoogleEmail.trim().toLowerCase();
        if (email == null || allowed == null || allowed.isBlank() || !email.equalsIgnoreCase(allowed)) {
            throw new UnauthorizedException("This Google account is not authorized for admin access");
        }

        User user = userRepository.findByFirebaseUid(uid).orElse(null);
        if (user == null) {
            user = userRepository.findByEmail(email).orElse(null);
        }
        if (user == null) {
            throw new UnauthorizedException("Admin account is not provisioned");
        }
        boolean admin = user.getRoles().stream().anyMatch(role ->
                "ROLE_ADMIN".equals(role.getName()) || "ROLE_SUPER_ADMIN".equals(role.getName()));
        if (!admin) {
            throw new UnauthorizedException("This account is not an administrator");
        }
        if (user.getFirebaseUid() == null) {
            user.setFirebaseUid(uid);
            user = userRepository.save(user);
        }
        requireActive(user);
        audit.record(OtpIdentifier.email(email), "ADMIN_FIREBASE_LOGIN", true, ip, userAgent);
        return toResponse(user);
    }

    /**
     * The single Google sign-in path for both roles. A verified Firebase ID token is mapped by its
     * verified email: exactly the configured Gmail becomes the administrator; every other Google
     * account becomes (or is updated as) a customer. Roles are always assigned here on the server.
     */
    @Transactional
    public AuthResponse googleLogin(String idToken, String ip, String userAgent) {
        FirebaseToken token = firebaseTokenVerifier.verify(idToken);
        String uid = token.getUid();
        if (uid == null || uid.isBlank()) {
            throw new UnauthorizedException("Invalid Firebase identity");
        }
        String email = normaliseEmail(token.getEmail());
        if (email == null) {
            throw new UnauthorizedException("Google account must have a verified email");
        }

        String allowed = adminGoogleEmail == null ? null : adminGoogleEmail.trim().toLowerCase();
        boolean isAdmin = allowed != null && !allowed.isBlank() && email.equalsIgnoreCase(allowed);

        User user = userRepository.findByFirebaseUid(uid).orElse(null);
        if (user == null) {
            user = userRepository.findByEmail(email).orElse(null);
        }
        if (user == null) {
            String name = token.getName() == null || token.getName().isBlank()
                    ? email.substring(0, email.indexOf('@')) : token.getName().trim();
            user = new User(name, email, passwordEncoder.encode(UUID.randomUUID().toString()));
            user.setEnabled(true);
            user = userRepository.save(user);
        }
        if (user.getFirebaseUid() == null || !uid.equals(user.getFirebaseUid())) {
            user.setFirebaseUid(uid);
        }

        var roles = user.getRoles();
        if (isAdmin) {
            roles.removeIf(role -> "ROLE_CUSTOMER".equals(role.getName()));
            roles.add(roleRepository.findByName(superAdmin ? "ROLE_SUPER_ADMIN" : "ROLE_ADMIN")
                    .orElseThrow(() -> new IllegalStateException("Admin role missing — check Flyway migrations")));
        } else {
            roles.removeIf(role -> "ROLE_ADMIN".equals(role.getName())
                    || "ROLE_SUPER_ADMIN".equals(role.getName()));
            roles.add(roleRepository.findByName("ROLE_CUSTOMER")
                    .orElseThrow(() -> new IllegalStateException("ROLE_CUSTOMER is missing")));
        }
        user = userRepository.save(user);
        requireActive(user);
        audit.record(OtpIdentifier.email(email), isAdmin ? "ADMIN_GOOGLE_LOGIN" : "CUSTOMER_GOOGLE_LOGIN",
                true, ip, userAgent);
        return toResponse(user);
    }

    // ---------- Registration ----------
    @Transactional
    public OtpSentResponse registerSendOtp(SendOtpRequest request, String ip, String userAgent) {
        String mobile = MobileNumber.local(request.mobile());
        if (request.fullName() == null || request.fullName().isBlank()) {
            throw new BadRequestException("Full name is required");
        }
        if (userRepository.existsByPhone(mobile)) {
            throw new BadRequestException("An account already exists for this mobile number. Please sign in.");
        }
        String email = normaliseEmail(request.email());
        if (email != null && userRepository.existsByEmail(email)) {
            throw new BadRequestException("An account with this email already exists");
        }

        otpService.issue(PURPOSE_REGISTER, OtpIdentifier.mobile(mobile),
                MobileNumber.e164(mobile), email, request.fullName().trim());
        audit.record(mobile, "REGISTER_OTP_SENT", true, ip, userAgent);
        return sentResponse(MobileNumber.mask(mobile));
    }

    @Transactional
    public AuthResponse registerVerifyOtp(VerifyOtpRequest request, String ip, String userAgent) {
        String mobile = MobileNumber.local(request.mobile());
        otpService.verify(PURPOSE_REGISTER, OtpIdentifier.mobile(mobile), request.otp());

        OtpVerification pending = otpService.latest(PURPOSE_REGISTER, OtpIdentifier.mobile(mobile));
        Role customerRole = roleRepository.findByName("ROLE_CUSTOMER")
                .orElseThrow(() -> new IllegalStateException("ROLE_CUSTOMER is missing — check Flyway migrations"));

        String email = pending.getEmail() == null || pending.getEmail().isBlank()
                ? mobile + "@jothienterprises.local" : pending.getEmail();

        User user = new User(pending.getFullName(), email,
                passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setPhone(mobile);
        user.getRoles().add(customerRole);
        User saved = userRepository.save(user);
        audit.record(mobile, "REGISTER_VERIFIED", true, ip, userAgent);
        return toResponse(saved);
    }

    // ---------- Customer login by mobile ----------
    @Transactional
    public OtpSentResponse loginSendOtp(SendOtpRequest request, String ip, String userAgent) {
        String mobile = MobileNumber.local(request.mobile());
        User user = userRepository.findByPhone(mobile)
                .orElseThrow(() -> new UnauthorizedException("No account found for this mobile number"));
        requireActive(user);
        otpService.issue(PURPOSE_LOGIN, OtpIdentifier.mobile(mobile),
                MobileNumber.e164(mobile), realEmail(user), null);
        audit.record(mobile, "LOGIN_OTP_SENT", true, ip, userAgent);
        return sentResponse(MobileNumber.mask(mobile));
    }

    @Transactional
    public AuthResponse loginVerifyOtp(VerifyOtpRequest request, String ip, String userAgent) {
        String mobile = MobileNumber.local(request.mobile());
        otpService.verify(PURPOSE_LOGIN, OtpIdentifier.mobile(mobile), request.otp());
        User user = userRepository.findByPhone(mobile)
                .orElseThrow(() -> new UnauthorizedException("No account found for this mobile number"));
        requireActive(user);
        audit.record(mobile, "LOGIN_VERIFIED", true, ip, userAgent);
        return toResponse(user);
    }

    // ---------- Customer login by email ----------
    @Transactional
    public OtpSentResponse loginEmailSendOtp(EmailLoginRequest request, String ip, String userAgent) {
        String email = normaliseEmail(request.email());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("No account found for this email address"));
        requireActive(user);
        String mobile = user.getPhone();
        otpService.issue(PURPOSE_EMAIL_LOGIN, OtpIdentifier.email(email),
                mobile == null || mobile.isBlank() ? null : MobileNumber.e164(mobile), email, null);
        audit.record(OtpIdentifier.email(email), "EMAIL_LOGIN_OTP_SENT", true, ip, userAgent);
        return sentResponse(maskEmail(email));
    }

    @Transactional
    public AuthResponse loginEmailVerifyOtp(EmailVerifyRequest request, String ip, String userAgent) {
        String email = normaliseEmail(request.email());
        otpService.verify(PURPOSE_EMAIL_LOGIN, OtpIdentifier.email(email), request.otp());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("No account found for this email address"));
        requireActive(user);
        audit.record(OtpIdentifier.email(email), "EMAIL_LOGIN_VERIFIED", true, ip, userAgent);
        return toResponse(user);
    }

    // ---------- Admin login (mobile only) ----------
    @Transactional
    public OtpSentResponse adminSendOtp(SendOtpRequest request, String ip, String userAgent) {
        String mobile = MobileNumber.local(request.mobile());
        User admin = requireAdminByMobile(mobile);
        otpService.issue(PURPOSE_ADMIN, OtpIdentifier.mobile(mobile),
                MobileNumber.e164(mobile), realEmail(admin), null);
        audit.record(mobile, "ADMIN_OTP_SENT", true, ip, userAgent);
        return sentResponse(MobileNumber.mask(mobile));
    }

    @Transactional
    public AuthResponse adminVerifyOtp(VerifyOtpRequest request, String ip, String userAgent) {
        String mobile = MobileNumber.local(request.mobile());
        otpService.verify(PURPOSE_ADMIN, OtpIdentifier.mobile(mobile), request.otp());
        User admin = requireAdminByMobile(mobile);
        audit.record(mobile, "ADMIN_VERIFIED", true, ip, userAgent);
        return toResponse(admin);
    }

    // ---------- Shared ----------
    @Transactional
    public OtpSentResponse resendOtp(ResendOtpRequest request, String ip, String userAgent) {
        String purpose = request.purpose() == null || request.purpose().isBlank()
                ? PURPOSE_LOGIN : request.purpose().trim().toUpperCase();
        if (!List.of(PURPOSE_REGISTER, PURPOSE_LOGIN, PURPOSE_EMAIL_LOGIN, PURPOSE_ADMIN).contains(purpose)) {
            throw new BadRequestException("Invalid OTP purpose");
        }

        if (PURPOSE_EMAIL_LOGIN.equals(purpose)) {
            String email = normaliseEmail(request.email());
            User user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new UnauthorizedException("No account found for this email address"));
            String mobile = user.getPhone();
            otpService.issue(purpose, OtpIdentifier.email(email),
                    mobile == null || mobile.isBlank() ? null : MobileNumber.e164(mobile), email, null);
            audit.record(OtpIdentifier.email(email), "OTP_RESENT", true, ip, userAgent);
            return sentResponse(maskEmail(email));
        }

        String mobile = MobileNumber.local(request.mobile());
        String email = realEmail(userRepository.findByPhone(mobile).orElse(null));
        otpService.issue(purpose, OtpIdentifier.mobile(mobile), MobileNumber.e164(mobile), email, null);
        audit.record(mobile, "OTP_RESENT", true, ip, userAgent);
        return sentResponse(MobileNumber.mask(mobile));
    }

    @Transactional
    public AuthResponse refresh(RefreshRequest request) {
        return toResponse(refreshTokenService.rotate(request.refreshToken()));
    }

    @Transactional
    public void logout(String refreshToken) {
        refreshTokenService.revoke(refreshToken);
    }

    private User requireAdminByMobile(String mobile) {
        User admin = userRepository.findByPhone(mobile)
                .orElseThrow(() -> new UnauthorizedException("No administrator found for this mobile number"));
        boolean isAdmin = admin.getRoles().stream().anyMatch(role ->
                role.getName().equals("ROLE_ADMIN") || role.getName().equals("ROLE_SUPER_ADMIN"));
        if (!isAdmin || !admin.isEnabled() || admin.isLocked()) {
            throw new UnauthorizedException("This mobile number is not an active administrator");
        }
        return admin;
    }

    private void requireActive(User user) {
        if (!user.isEnabled() || user.isLocked()) {
            throw new UnauthorizedException("This account is not active");
        }
    }

    private String normaliseEmail(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim().toLowerCase(Locale.ROOT);
    }

    private String realEmail(User user) {
        if (user == null || user.getEmail() == null || user.getEmail().isBlank()
                || user.getEmail().endsWith("@jothienterprises.local")) {
            return null;
        }
        return user.getEmail();
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 2) {
            return "***" + email.substring(Math.max(at, 0));
        }
        return email.substring(0, 2) + "***" + email.substring(at);
    }

    // ---------- TOTP authenticator (no SMS provider needed) ----------
    @Transactional
    public TotpEnrollResponse totpEnrollStart(TotpEnrollRequest request, String ip, String userAgent) {
        String email = normaliseEmail(request.email());
        rateLimiter.check("totp-enroll:" + email);
        if (userRepository.existsByEmail(email)) {
            throw new BadRequestException("An account with this email already exists");
        }

        String base32Secret = Base32.encode(Base32.randomSecret());
        User user = new User(request.fullName().trim(), email,
                passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setEnabled(false); // activated only after the first valid authenticator code
        user.setPhone(request.mobile());
        user.getRoles().add(roleRepository.findByName("ROLE_CUSTOMER")
                .orElseThrow(() -> new IllegalStateException("ROLE_CUSTOMER is missing")));
        User saved = userRepository.save(user);
        totpRepository.save(new TotpEnrollment(saved, totpEncryption.encrypt(base32Secret)));
        audit.record(OtpIdentifier.email(email), "TOTP_ENROLL_STARTED", true, ip, userAgent);

        return new TotpEnrollResponse(
                email,
                base32Secret,
                Base32.otpAuthUri(email, base32Secret),
                "Add this secret to Google Authenticator / Authy, then enter a 6-digit code to activate.");
    }

    @Transactional
    public AuthResponse totpEnrollVerify(TotpVerifyRequest request, String ip, String userAgent) {
        String email = normaliseEmail(request.email());
        rateLimiter.check("totp-enroll-verify:" + email);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("No pending enrollment for this email"));
        TotpEnrollment enrollment = totpRepository.findTopByUserIdOrderByCreatedAtDesc(user.getId())
                .orElseThrow(() -> new UnauthorizedException("No pending enrollment for this email"));
        if (enrollment.isConfirmed()) {
            throw new BadRequestException("This authenticator is already confirmed. Please sign in.");
        }
        if (!totpService.verify(totpEncryption.decrypt(enrollment.getSecretCipher()), request.code())) {
            throw new UnauthorizedException("Invalid authenticator code");
        }
        enrollment.confirm();
        totpRepository.save(enrollment);
        user.setEnabled(true);
        userRepository.save(user);
        audit.record(OtpIdentifier.email(email), "TOTP_ENROLL_VERIFIED", true, ip, userAgent);
        return toResponse(user);
    }

    @Transactional
    public AuthResponse totpLoginVerify(TotpVerifyRequest request, String ip, String userAgent) {
        String email = normaliseEmail(request.email());
        rateLimiter.check("totp-login:" + email);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("No account found for this email"));
        requireActive(user);
        TotpEnrollment enrollment = totpRepository.findTopByUserIdOrderByCreatedAtDesc(user.getId())
                .orElseThrow(() -> new UnauthorizedException("No authenticator is enrolled for this account"));
        if (!enrollment.isConfirmed()) {
            throw new UnauthorizedException("Authenticator enrollment is not complete");
        }
        if (!totpService.verify(totpEncryption.decrypt(enrollment.getSecretCipher()), request.code())) {
            throw new UnauthorizedException("Invalid authenticator code");
        }
        audit.record(OtpIdentifier.email(email), "TOTP_LOGIN", true, ip, userAgent);
        return toResponse(user);
    }

    // ---------- Email magic links (no SMS provider needed) ----------
    @Transactional
    public MagicLinkSentResponse magicLinkSend(MagicLinkRequest request, String ip, String userAgent) {
        String email = normaliseEmail(request.email());
        rateLimiter.check("magic-link:" + email);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("No account found for this email"));
        requireActive(user);

        byte[] bytes = new byte[32];
        new java.security.SecureRandom().nextBytes(bytes);
        String raw = java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        magicLinkRepository.deleteAllByUserId(user.getId());
        magicLinkRepository.save(new MagicLink(user, sha256Hex(raw),
                java.time.LocalDateTime.now(java.time.ZoneOffset.UTC).plusMinutes(5)));

        String link = publicAppUrl + "/auth/magic-link?token=" + raw;
        emailOtpService.sendHtml(email, "Your Jothi Enterprises sign-in link",
                "<p>Use this link to sign in to Jothi Enterprises:</p>"
                        + "<p><a href=\"" + link + "\">Sign in</a></p>"
                        + "<p>It expires in 5 minutes and can be used once. "
                        + "If you did not request this, ignore this email.</p>");
        audit.record(OtpIdentifier.email(email), "MAGIC_LINK_SENT", true, ip, userAgent);
        return new MagicLinkSentResponse(maskEmail(email), 300);
    }

    @Transactional
    public AuthResponse magicLinkVerify(MagicLinkVerifyRequest request, String ip, String userAgent) {
        MagicLink link = magicLinkRepository.findByTokenHash(sha256Hex(request.token()))
                .orElseThrow(() -> new UnauthorizedException("Invalid or already used sign-in link"));
        if (!link.isValid()) {
            throw new BadRequestException("Sign-in link has expired");
        }
        link.consume();
        magicLinkRepository.save(link);
        audit.record(OtpIdentifier.email(link.getUser().getEmail()), "MAGIC_LINK_USED", true, ip, userAgent);
        return toResponse(link.getUser());
    }

    private String sha256Hex(String value) {
        try {
            return java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    private OtpSentResponse sentResponse(String destination) {
        return new OtpSentResponse(
                destination,
                otpService.expiresInSeconds(),
                otpService.resendAfterSeconds(),
                smsProperties.getProvider(),
                "dev".equalsIgnoreCase(smsProperties.getProvider()),
                otpService.emailDelivered());
    }

    private AuthResponse toResponse(User user) {
        List<String> roles = user.getRoles().stream().map(Role::getName).toList();
        java.util.Map<String, Object> claims = new java.util.HashMap<>();
        if (user.getFirebaseUid() != null && !user.getFirebaseUid().isBlank()) {
            claims.put("firebaseUid", user.getFirebaseUid());
        }
        String token = jwtService.generateToken(user.getEmail(), roles, claims);
        String refreshToken = refreshTokenService.issue(user);
        return new AuthResponse(
                token,
                "Bearer",
                jwtProperties.getExpirationMs() > 0 ? jwtProperties.getExpirationMs() : 86_400_000L,
                user.getEmail(),
                user.getFullName(),
                user.getPhone() == null ? "" : MobileNumber.mask(user.getPhone()),
                roles,
                refreshToken,
                "dev".equalsIgnoreCase(smsProperties.getProvider()));
    }
}
