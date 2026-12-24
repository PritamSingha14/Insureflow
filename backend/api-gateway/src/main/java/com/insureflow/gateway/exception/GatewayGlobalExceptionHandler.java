package com.insureflow.gateway.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.webflux.error.ErrorWebExceptionHandler;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

// Formats gateway routing and downstream connectivity errors into InsureFlow's standard JSON error structure.
@Component
@Order(-2)
public class GatewayGlobalExceptionHandler implements ErrorWebExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GatewayGlobalExceptionHandler.class);

    @Override
    public Mono<Void> handle(ServerWebExchange exchange, Throwable ex) {
        ServerHttpResponse response = exchange.getResponse();
        if (response.isCommitted()) {
            return Mono.error(ex);
        }

        HttpStatusCode status = HttpStatus.SERVICE_UNAVAILABLE;
        String errorCode = "GATEWAY_SERVICE_UNAVAILABLE";
        String message = "Downstream service is temporarily unavailable. Please try again.";

        if (ex instanceof ResponseStatusException rse) {
            status = rse.getStatusCode();
            if (status.value() == HttpStatus.NOT_FOUND.value()) {
                errorCode = "ROUTE_NOT_FOUND";
                message = "The requested endpoint does not exist.";
            } else if (status.value() == HttpStatus.PAYLOAD_TOO_LARGE.value()) {
                errorCode = "PAYLOAD_TOO_LARGE";
                message = "Uploaded file exceeds the maximum allowed request size.";
            } else {
                errorCode = "GATEWAY_ERROR";
                message = rse.getReason() != null ? rse.getReason() : "Request could not be processed.";
            }
        }

        String path = exchange.getRequest().getURI().getPath();
        log.warn("Gateway error on path={} status={} code={}: {}", path, status.value(), errorCode, ex.getMessage());

        response.setStatusCode(status);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);

        String body = String.format(
                "{\"timestamp\":\"%s\",\"status\":%d,\"errorCode\":\"%s\",\"message\":\"%s\",\"path\":\"%s\"}",
                Instant.now().toString(),
                status.value(),
                errorCode,
                escapeJson(message),
                escapeJson(path));

        DataBuffer buffer = response.bufferFactory().wrap(body.getBytes(StandardCharsets.UTF_8));
        return response.writeWith(Mono.just(buffer));
    }

    private String escapeJson(String value) {
        if (value == null) {
            return "";
        }
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
