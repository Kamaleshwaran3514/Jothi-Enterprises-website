package com.jothienterprises;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

/** Verifies that the Spring context (including Flyway migrations) starts. */
@SpringBootTest
@ActiveProfiles("local")
@TestPropertySource(properties = "spring.datasource.url=jdbc:h2:mem:jothicontext;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
class JothiEnterprisesApplicationTests {

    @Test
    void contextLoads() {
        // Context startup is the assertion.
    }
}
