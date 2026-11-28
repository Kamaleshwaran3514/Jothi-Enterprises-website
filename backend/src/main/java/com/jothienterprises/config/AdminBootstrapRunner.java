package com.jothienterprises.config;

import com.jothienterprises.user.entity.Role;
import com.jothienterprises.user.entity.User;
import com.jothienterprises.user.repository.RoleRepository;
import com.jothienterprises.user.repository.UserRepository;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Secure backend provisioning for administrators. This is NOT a public registration page.
 * Admin access is granted only from operator-supplied environment variables: a mobile number
 * creates the first admin, and a Firebase/Google email grants admin to an existing account.
 * No password is used anywhere; authentication is OTP/Firebase only.
 */
@Component
public class AdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${JOTHI_ADMIN_PHONE:}")
    private String adminPhone;

    @Value("${JOTHI_ADMIN_EMAIL:}")
    private String adminEmail;

    @Value("${JOTHI_ADMIN_NAME:Jothi Enterprises Admin}")
    private String adminName;

    @Value("${JOTHI_ADMIN_GOOGLE_EMAIL:}")
    private String adminGoogleEmail;

    @Value("${JOTHI_SUPER_ADMIN:false}")
    private boolean superAdmin;

    public AdminBootstrapRunner(UserRepository userRepository,
                                RoleRepository roleRepository,
                                PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        provisionPhoneAdmin();
        provisionGoogleAdmin();
    }

    private void provisionPhoneAdmin() {
        if (adminPhone == null || adminPhone.isBlank()) {
            log.info("Admin provisioning skipped: JOTHI_ADMIN_PHONE not set.");
            return;
        }
        String phone = adminPhone.replaceAll("[^0-9]", "");
        if (phone.length() == 12 && phone.startsWith("91")) {
            phone = phone.substring(2);
        }
        if (!phone.matches("[6-9][0-9]{9}")) {
            log.warn("Admin provisioning skipped: JOTHI_ADMIN_PHONE is not a valid Indian mobile number.");
            return;
        }
        if (userRepository.existsByPhone(phone)) {
            log.info("Admin provisioning skipped: account already exists for this mobile number.");
            return;
        }

        String email = (adminEmail == null || adminEmail.isBlank())
                ? phone + "@jothienterprises.local"
                : adminEmail.trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            log.warn("Admin provisioning skipped: email already in use.");
            return;
        }

        Role role = adminRole();
        User admin = new User(adminName, email, passwordEncoder.encode(UUID.randomUUID().toString()));
        admin.setPhone(phone);
        admin.getRoles().add(role);
        userRepository.save(admin);
        log.info("Jothi Enterprises {} provisioned for mobile {}***{} (OTP login only).",
                superAdmin ? "super admin" : "admin", phone.substring(0, 2), phone.substring(phone.length() - 2));
    }

    /** Grants admin to an existing account after its Firebase/Google identity has been verified once. */
    private void provisionGoogleAdmin() {
        if (adminGoogleEmail == null || adminGoogleEmail.isBlank()) {
            return;
        }
        String email = adminGoogleEmail.trim().toLowerCase();
        Optional<User> existing = userRepository.findByEmail(email);
        if (existing.isEmpty()) {
            log.warn("Google admin provisioning skipped: no account for the configured email. "
                    + "Sign in with Google once, then restart the backend.");
            return;
        }

        User user = existing.get();
        String roleName = superAdmin ? "ROLE_SUPER_ADMIN" : "ROLE_ADMIN";
        if (user.getRoles().stream().anyMatch(role -> roleName.equals(role.getName()))) {
            log.info("Google admin provisioning skipped: account already has {}.", roleName);
            return;
        }

        user.getRoles().add(adminRole());
        userRepository.save(user);
        log.info("Jothi Enterprises {} granted to the operator-configured Google account.", roleName);
    }

    private Role adminRole() {
        return roleRepository.findByName(superAdmin ? "ROLE_SUPER_ADMIN" : "ROLE_ADMIN")
                .orElseThrow(() -> new IllegalStateException("Admin role missing — check Flyway migrations"));
    }
}
