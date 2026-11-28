package com.jothienterprises.auth.sms;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;

/** Selects the configured SMS provider. Authentication code only depends on this gateway. */
@Service
public class SmsGateway {

    private final SmsProperties properties;
    private final Map<String, SmsProvider> providers;
    private final Environment environment;

    public SmsGateway(SmsProperties properties, List<SmsProvider> providers, Environment environment) {
        this.properties = properties;
        this.providers = providers.stream()
                .collect(Collectors.toMap(SmsProvider::name, Function.identity()));
        this.environment = environment;
    }

    public void sendOtp(String mobileE164, String otp) {
        SmsProvider provider = provider();
        provider.sendOtp(mobileE164, otp);
    }

    public String providerName() {
        return provider().name();
    }

    private SmsProvider provider() {
        String name = properties.getProvider() == null ? "dev" : properties.getProvider().trim().toLowerCase();
        if ("dev".equals(name) && isProduction()) {
            throw new SmsDeliveryException("The dev SMS provider is not allowed in production");
        }
        SmsProvider provider = providers.get(name);
        if (provider == null) {
            throw new SmsDeliveryException("Unknown SMS provider: " + name);
        }
        return provider;
    }

    private boolean isProduction() {
        return Arrays.asList(environment.getActiveProfiles()).contains("prod")
                || Arrays.asList(environment.getActiveProfiles()).contains("production");
    }
}
