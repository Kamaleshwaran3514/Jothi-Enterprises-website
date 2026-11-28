package com.jothienterprises.auth;

import com.jothienterprises.auth.firebase.FirebaseProperties;
import com.jothienterprises.auth.firebase.FirebaseTokenVerifier;
import com.jothienterprises.exception.BadRequestException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

class FirebaseDisabledTest {

    @Test
    void disabledVerifierRejectsTokensClearly() {
        FirebaseTokenVerifier verifier = new FirebaseTokenVerifier(new FirebaseProperties());
        assertThatThrownBy(() -> verifier.verify("anything"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("not configured");
    }
}
