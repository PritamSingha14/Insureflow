package com.insureflow.claim.client;

import feign.RequestInterceptor;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

// Attaches the shared internal service token and correlation ID to outgoing OpenFeign calls.
@Configuration
public class FeignClientConfig {

    @Value("${insureflow.internal.token:insureflow-dev-internal-token}")
    private String internalToken;

    @Bean
    public RequestInterceptor internalServiceRequestInterceptor() {
        return template -> {
            template.header("X-Internal-Service-Token", internalToken);
            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
                HttpServletRequest req = attrs.getRequest();
                String correlationId = req.getHeader("X-Correlation-Id");
                if (correlationId != null && !correlationId.isBlank()) {
                    template.header("X-Correlation-Id", correlationId);
                }
            }
        };
    }
}
