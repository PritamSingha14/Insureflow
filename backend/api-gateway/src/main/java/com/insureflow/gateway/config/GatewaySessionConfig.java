package com.insureflow.gateway.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.server.session.CookieWebSessionIdResolver;
import org.springframework.web.server.session.WebSessionIdResolver;

// Configures reactive WebSession cookie settings to match the servlet services' INSUREFLOW_SESSION cookie.
@Configuration
public class GatewaySessionConfig {

    @Bean
    public WebSessionIdResolver webSessionIdResolver(
            @Value("${insureflow.session.cookie-name:INSUREFLOW_SESSION}") String cookieName) {
        CookieWebSessionIdResolver resolver = new CookieWebSessionIdResolver();
        resolver.setCookieName(cookieName);
        resolver.addCookieInitializer(builder -> builder
                .path("/")
                .httpOnly(true)
                .sameSite("Lax"));
        return resolver;
    }
}
