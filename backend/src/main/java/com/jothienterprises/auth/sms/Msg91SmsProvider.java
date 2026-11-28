package com.jothienterprises.auth.sms;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.springframework.stereotype.Component;

/** Real MSG91 OTP delivery. Credentials and template settings come from the environment. */
@Component
public class Msg91SmsProvider implements SmsProvider {

    private static final String ENDPOINT = "https://control.msg91.com/api/v5/otp";

    private final SmsProperties properties;
    private final HttpClient httpClient = HttpClient.newHttpClient();

    public Msg91SmsProvider(SmsProperties properties) {
        this.properties = properties;
    }

    @Override
    public String name() {
        return "msg91";
    }

    @Override
    public void sendOtp(String mobileE164, String otp) {
        if (properties.getMsg91AuthKey().isBlank()
                || properties.getMsg91TemplateId().isBlank()
                || properties.getMsg91SenderId().isBlank()) {
            throw new SmsDeliveryException("MSG91 is not configured (auth key, template id and sender id are required)");
        }

        String digits = mobileE164.replaceAll("\\D", "");
        try {
            String query = "authkey=" + enc(properties.getMsg91AuthKey())
                    + "&template_id=" + enc(properties.getMsg91TemplateId())
                    + "&mobile=" + enc(digits)
                    + "&sender=" + enc(properties.getMsg91SenderId())
                    + "&otp=" + enc(otp)
                    + "&realMessageRequest=true";

            HttpRequest request = HttpRequest.newBuilder(URI.create(ENDPOINT + "?" + query))
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("{}"))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new SmsDeliveryException("MSG91 rejected the OTP request (HTTP " + response.statusCode() + ")");
            }
            if (response.body() != null && response.body().contains("\"type\":\"error\"")) {
                throw new SmsDeliveryException("MSG91 reported an error for the OTP request");
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new SmsDeliveryException("Interrupted while sending OTP", ex);
        } catch (java.io.IOException ex) {
            throw new SmsDeliveryException("Could not reach MSG91", ex);
        }
    }

    private String enc(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
