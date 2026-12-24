package com.insureflow.gateway.filter;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.util.UUID;

// Strips spoofed internal headers from external clients and guarantees a correlation ID on every request.
@Component
public class CorrelationAndHeaderSanitizerFilter implements WebFilter, Ordered {

    private static final Logger log = LoggerFactory.getLogger(CorrelationAndHeaderSanitizerFilter.class);
    public static final String CORRELATION_HEADER = "X-Correlation-Id";

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        String existingCorrelation = exchange.getRequest().getHeaders().getFirst(CORRELATION_HEADER);
        String correlationId = (existingCorrelation != null && !existingCorrelation.isBlank())
                ? existingCorrelation
                : UUID.randomUUID().toString();

        // Remove internal headers so external callers cannot spoof user identity or internal tokens
        ServerHttpRequest sanitizedRequest = exchange.getRequest().mutate()
                .headers(headers -> {
                    headers.remove("X-Internal-Service-Token");
                    headers.remove("X-User-Id");
                    headers.remove("X-User-Role");
                    headers.remove("X-User-Email");
                    headers.set(CORRELATION_HEADER, correlationId);
                })
                .build();

        exchange.getResponse().getHeaders().set(CORRELATION_HEADER, correlationId);

        log.debug("Gateway routing {} {} [correlationId={}]",
                sanitizedRequest.getMethod(),
                sanitizedRequest.getURI().getPath(),
                correlationId);

        return chain.filter(exchange.mutate().request(sanitizedRequest).build());
    }
}
