package com.insureflow.policy.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI policyServiceOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("InsureFlow Policy Service API")
                        .version("1.0.0")
                        .description("Vehicle insurance policies, eligibility checks, and coverage usage tracking."));
    }
}
