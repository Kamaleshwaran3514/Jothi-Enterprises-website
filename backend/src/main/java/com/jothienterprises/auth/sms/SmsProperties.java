package com.jothienterprises.auth.sms;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** SMS configuration. All credentials come from the environment. */
@ConfigurationProperties(prefix = "sms")
public class SmsProperties {

    /** dev or msg91. dev never sends a real SMS. */
    private String provider = "dev";
    private String countryCode = "91";
    private String msg91AuthKey = "";
    private String msg91TemplateId = "";
    private String msg91SenderId = "";
    private String devOtpFile = "target/dev-sms-otps.log";

    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }
    public String getCountryCode() { return countryCode; }
    public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
    public String getMsg91AuthKey() { return msg91AuthKey; }
    public void setMsg91AuthKey(String msg91AuthKey) { this.msg91AuthKey = msg91AuthKey; }
    public String getMsg91TemplateId() { return msg91TemplateId; }
    public void setMsg91TemplateId(String msg91TemplateId) { this.msg91TemplateId = msg91TemplateId; }
    public String getMsg91SenderId() { return msg91SenderId; }
    public void setMsg91SenderId(String msg91SenderId) { this.msg91SenderId = msg91SenderId; }
    public String getDevOtpFile() { return devOtpFile; }
    public void setDevOtpFile(String devOtpFile) { this.devOtpFile = devOtpFile; }
}
