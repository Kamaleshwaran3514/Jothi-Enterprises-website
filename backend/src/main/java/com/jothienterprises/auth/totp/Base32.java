package com.jothienterprises.auth.totp;

import java.nio.charset.StandardCharsets;

/** Minimal RFC 4648 Base32 codec (no third-party dependency). */
public final class Base32 {

    private static final char[] ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".toCharArray();

    private Base32() { }

    public static String encode(byte[] data) {
        StringBuilder out = new StringBuilder();
        int bits = 0;
        int value = 0;
        for (byte b : data) {
            value = (value << 8) | (b & 0xff);
            bits += 8;
            while (bits >= 5) {
                out.append(ALPHABET[(value >>> (bits - 5)) & 31]);
                bits -= 5;
            }
        }
        if (bits > 0) {
            out.append(ALPHABET[(value << (5 - bits)) & 31]);
        }
        return out.toString();
    }

    public static byte[] decode(String encoded) {
        String clean = encoded.replace("=", "").replaceAll("\\s", "").toUpperCase();
        int bits = 0;
        int value = 0;
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        for (char c : clean.toCharArray()) {
            int index = new String(ALPHABET).indexOf(c);
            if (index < 0) {
                throw new IllegalArgumentException("Invalid Base32 character: " + c);
            }
            value = (value << 5) | index;
            bits += 5;
            if (bits >= 8) {
                out.write((value >>> (bits - 8)) & 0xff);
                bits -= 8;
            }
        }
        return out.toByteArray();
    }

    public static byte[] randomSecret() {
        byte[] bytes = new byte[20];
        new java.security.SecureRandom().nextBytes(bytes);
        return bytes;
    }

    public static String otpAuthUri(String label, String base32Secret) {
        String issuer = "Jothi%20Enterprises";
        String account = label.replace(" ", "%20");
        return "otpauth://totp/" + issuer + ":" + account
                + "?secret=" + base32Secret + "&issuer=" + issuer
                + "&algorithm=SHA1&digits=6&period=30";
    }
}
