package com.insureflow.review.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI reviewServiceOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("InsureFlow Review Service API")
                        .version("1.0.0")
                        .description("Officer dashboard, policy & document verification, claim approval, and review audit trail."));
    }
}
