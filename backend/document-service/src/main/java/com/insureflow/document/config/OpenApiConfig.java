package com.insureflow.document.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI documentServiceOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("InsureFlow Document Service API")
                        .version("1.0.0")
                        .description("Claim document uploads to private Amazon S3, metadata in PostgreSQL, and pre-signed downloads."));
    }
}
