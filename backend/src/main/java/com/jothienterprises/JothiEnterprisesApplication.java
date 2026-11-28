package com.jothienterprises;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/** Entry point for the Jothi Enterprises backend. */
@SpringBootApplication
@ConfigurationPropertiesScan
public class JothiEnterprisesApplication {

    public static void main(String[] args) {
        SpringApplication.run(JothiEnterprisesApplication.class, args);
    }
}
