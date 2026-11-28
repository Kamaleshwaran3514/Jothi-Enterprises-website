package com.jothienterprises.auth.firebase;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Public browser configuration plus server-side enablement flag. */
@ConfigurationProperties(prefix = "app.firebase")
public class FirebaseProperties {

    private boolean enabled;
    private String apiKey = "";
    private String authDomain = "";
    private String projectId = "";
    private String appId = "";
    private String storageBucket = "";
    private String messagingSenderId = "";
    private String googleClientId = "";
    /** Inline service-account JSON, or a file path when serviceAccountFile is set. */
    private String serviceAccountJson = "";
    private String serviceAccountFile = "";

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public String getApiKey() { return apiKey; }
    public void setApiKey(String apiKey) { this.apiKey = apiKey; }
    public String getAuthDomain() { return authDomain; }
    public void setAuthDomain(String authDomain) { this.authDomain = authDomain; }
    public String getProjectId() { return projectId; }
    public void setProjectId(String projectId) { this.projectId = projectId; }
    public String getAppId() { return appId; }
    public void setAppId(String appId) { this.appId = appId; }
    public String getStorageBucket() { return storageBucket; }
    public void setStorageBucket(String storageBucket) { this.storageBucket = storageBucket; }
    public String getMessagingSenderId() { return messagingSenderId; }
    public void setMessagingSenderId(String messagingSenderId) { this.messagingSenderId = messagingSenderId; }
    public String getGoogleClientId() { return googleClientId; }
    public void setGoogleClientId(String googleClientId) { this.googleClientId = googleClientId; }
    public String getServiceAccountJson() { return serviceAccountJson; }
    public void setServiceAccountJson(String serviceAccountJson) { this.serviceAccountJson = serviceAccountJson; }
    public String getServiceAccountFile() { return serviceAccountFile; }
    public void setServiceAccountFile(String serviceAccountFile) { this.serviceAccountFile = serviceAccountFile; }
}
