package com.jothienterprises.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.firebase.auth.FirebaseToken;
import com.jothienterprises.auth.firebase.FirebaseTokenVerifier;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The single Google login endpoint assigns roles on the server for both customer and admin. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("local")
@TestPropertySource(properties = {
        "app.admin.google-email=admin@example.com",
        "JOTHI_SUPER_ADMIN=true",
        "spring.datasource.url=jdbc:h2:mem:jothitest;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1"
})
class GoogleAuthIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @MockitoBean private FirebaseTokenVerifier verifier;

    @Test
    void newGoogleAccountBecomesCustomer() throws Exception {
        stubToken("customer-uid", "shopper@example.com", "Shopper");

        String token = signIn()
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roles", hasItem("ROLE_CUSTOMER")))
                .andExpect(jsonPath("$.data.roles", not(hasItem("ROLE_ADMIN"))))
                .andExpect(jsonPath("$.data.roles", not(hasItem("ROLE_SUPER_ADMIN"))))
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        String jwt = objectMapper.readTree(token).at("/data/token").asText();

        mockMvc.perform(get("/api/v1/admin/dashboard").header("Authorization", "Bearer " + jwt))
                .andExpect(status().isForbidden());
    }

    @Test
    void configuredAdminEmailGetsAdminRoleAndCanUseAdminApi() throws Exception {
        stubToken("admin-uid", "admin@example.com", "Jothi Admin");

        String response = signIn()
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roles", hasItem("ROLE_SUPER_ADMIN")))
                .andExpect(jsonPath("$.data.roles", not(hasItem("ROLE_CUSTOMER"))))
                .andReturn().getResponse().getContentAsString();
        String jwt = objectMapper.readTree(response).at("/data/token").asText();

        mockMvc.perform(get("/api/v1/admin/dashboard").header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk());
    }

    @Test
    void invalidFirebaseTokenIsRejected() throws Exception {
        when(verifier.verify("test-token")).thenThrow(
                new com.jothienterprises.exception.UnauthorizedException("Invalid Firebase identity"));

        signIn().andExpect(status().is4xxClientError());
    }

    private void stubToken(String uid, String email, String name) throws Exception {
        FirebaseToken token = mock(FirebaseToken.class);
        when(token.getUid()).thenReturn(uid);
        when(token.getEmail()).thenReturn(email);
        when(token.getName()).thenReturn(name);
        when(token.getClaims()).thenReturn(Map.of("email_verified", true));
        when(verifier.verify("test-token")).thenReturn(token);
    }

    private org.springframework.test.web.servlet.ResultActions signIn() throws Exception {
        return mockMvc.perform(post("/api/v1/auth/google/verify")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("idToken", "test-token"))));
    }
}
