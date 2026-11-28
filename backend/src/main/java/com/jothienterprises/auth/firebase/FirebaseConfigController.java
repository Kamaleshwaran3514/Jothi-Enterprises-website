package com.jothienterprises.auth.firebase;

import com.jothienterprises.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public browser config: Firebase web keys are safe to ship to clients; service-account keys are not. */
@RestController
@RequestMapping("/api/v1/config")
public class FirebaseConfigController {

    private final FirebaseProperties properties;

    public FirebaseConfigController(FirebaseProperties properties) {
        this.properties = properties;
    }

    @Operation(summary = "Public Firebase web configuration")
    @GetMapping("/firebase")
    public ApiResponse<Map<String, Object>> firebase() {
        return ApiResponse.ok(Map.of(
                "enabled", properties.isEnabled(),
                "apiKey", properties.getApiKey(),
                "authDomain", properties.getAuthDomain(),
                "projectId", properties.getProjectId(),
                "appId", properties.getAppId(),
                "storageBucket", properties.getStorageBucket(),
                "messagingSenderId", properties.getMessagingSenderId(),
                "googleClientId", properties.getGoogleClientId()));
    }
}
