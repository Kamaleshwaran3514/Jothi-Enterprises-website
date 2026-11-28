package com.jothienterprises.auth.sms;

/** Provider abstraction so authentication logic never depends on a specific SMS vendor. */
public interface SmsProvider {

    String name();

    /** Sends a one-time password to an E.164 mobile number. Throws on failure. */
    void sendOtp(String mobileE164, String otp);
}
