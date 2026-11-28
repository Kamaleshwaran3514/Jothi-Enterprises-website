package com.jothienterprises.auth.util;

import com.jothienterprises.exception.BadRequestException;

/** Normalises Indian mobile numbers to E.164 and to the 10-digit local form used in the DB. */
public final class MobileNumber {

    private MobileNumber() { }

    public static String local(String raw) {
        String digits = digits(raw);
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        }
        if (!digits.matches("[6-9][0-9]{9}")) {
            throw new BadRequestException("Enter a valid 10-digit Indian mobile number");
        }
        return digits;
    }

    public static String e164(String raw) {
        return "+91" + local(raw);
    }

    public static String mask(String raw) {
        String local = local(raw);
        return "XXXXXX" + local.substring(local.length() - 4);
    }

    private static String digits(String raw) {
        if (raw == null) {
            return "";
        }
        return raw.replaceAll("[^0-9]", "");
    }
}
