package com.jothienterprises.config;

import com.jothienterprises.exception.IllegalConfigurationException;
import java.util.Arrays;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** Fails fast on unsafe production configuration. */
@Component
@Profile({"prod", "production"})
public class ProductionConfigValidator implements ApplicationRunner {

    @Value("${jwt.secret:}") private String jwtSecret;
    @Value("${spring.datasource.url:}") private String dbUrl;
    @Value("${app.cors.allowed-origins:}") private String corsOrigins;
    @Value("${sms.provider:}") private String smsProvider;

    @Override
    public void run(ApplicationArguments args) {
        if (jwtSecret == null || jwtSecret.length() < 32) {
            throw new IllegalConfigurationException("JWT_SECRET must be at least 32 characters in production");
        }
        if (dbUrl == null || dbUrl.isBlank() || dbUrl.toLowerCase().contains("h2")) {
            throw new IllegalConfigurationException("Production must use persistent MySQL via DB_URL");
        }
        if (corsOrigins == null || corsOrigins.isBlank()
                || Arrays.stream(corsOrigins.split(",")).anyMatch(o -> o.contains("localhost"))) {
            throw new IllegalConfigurationException("CORS_ALLOWED_ORIGINS must list real HTTPS origins");
        }
        if ("dev".equalsIgnoreCase(smsProvider == null ? "" : smsProvider.trim())) {
            throw new IllegalConfigurationException("The dev SMS provider is forbidden in production");
        }
    }
}
