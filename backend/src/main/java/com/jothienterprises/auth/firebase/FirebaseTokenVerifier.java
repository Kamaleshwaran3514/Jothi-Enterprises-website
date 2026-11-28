package com.jothienterprises.auth.firebase;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import jakarta.annotation.PostConstruct;
import java.io.ByteArrayInputStream;
import java.io.FileInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Verifies Firebase ID tokens server-side. The browser is never trusted: every Firebase sign-in
 * must be exchanged here for a Jothi Enterprises JWT.
 */
@Service
public class FirebaseTokenVerifier {

    private static final Logger log = LoggerFactory.getLogger(FirebaseTokenVerifier.class);

    private final FirebaseProperties properties;
    private FirebaseAuth auth;

    public FirebaseTokenVerifier(FirebaseProperties properties) {
        this.properties = properties;
    }

    @PostConstruct
    public void initialise() {
        if (!properties.isEnabled()) {
            log.info("Firebase authentication is disabled.");
            return;
        }
        try {
            FirebaseApp app;
            if (!FirebaseApp.getApps().isEmpty()) {
                app = FirebaseApp.getInstance();
            } else {
                FirebaseOptions.Builder builder = FirebaseOptions.builder()
                        .setCredentials(credentials());
                if (properties.getProjectId() != null && !properties.getProjectId().isBlank()) {
                    builder.setProjectId(properties.getProjectId());
                }
                app = FirebaseApp.initializeApp(builder.build());
            }
            this.auth = FirebaseAuth.getInstance(app);
            log.info("Firebase authentication enabled for project {}.",
                    properties.getProjectId() == null ? "(from credentials)" : properties.getProjectId());
        } catch (Exception ex) {
            throw new IllegalStateException("Firebase Admin SDK could not be initialised: " + ex.getMessage(), ex);
        }
    }

    private GoogleCredentials credentials() throws Exception {
        String inline = properties.getServiceAccountJson();
        if (inline != null && !inline.isBlank()) {
            return GoogleCredentials.fromStream(
                    new ByteArrayInputStream(inline.getBytes(StandardCharsets.UTF_8)));
        }
        String file = properties.getServiceAccountFile();
        if (file != null && !file.isBlank()) {
            try (InputStream in = new FileInputStream(file)) {
                return GoogleCredentials.fromStream(in);
            }
        }
        // Standard ADC fallback (GOOGLE_APPLICATION_CREDENTIALS or workload identity).
        return GoogleCredentials.getApplicationDefault();
    }

    /** Verifies signature, expiry, issuer and audience. Throws IllegalStateException when disabled. */
    public FirebaseToken verify(String idToken) {
        if (auth == null) {
            throw new com.jothienterprises.exception.BadRequestException(
                    "Firebase sign-in is not configured on this server");
        }
        try {
            return auth.verifyIdToken(idToken);
        } catch (FirebaseAuthException ex) {
            throw new com.jothienterprises.exception.UnauthorizedException("Invalid or expired Firebase token");
        }
    }
}
