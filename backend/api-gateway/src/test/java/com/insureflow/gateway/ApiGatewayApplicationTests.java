package com.insureflow.gateway;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webtestclient.autoconfigure.AutoConfigureWebTestClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.reactive.server.WebTestClient;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureWebTestClient
@ActiveProfiles("test")
class ApiGatewayApplicationTests {

    @Autowired
    private WebTestClient webTestClient;

    @Test
    void internalEndpointsAreBlockedWith403() {
        // External requests to /internal/** must be rejected by InternalRouteBlockFilter
        webTestClient.get()
                .uri("/internal/claims/CLM-2026-000001")
                .exchange()
                .expectStatus().isForbidden()
                .expectHeader().exists("X-Correlation-Id")
                .expectBody()
                .jsonPath("$.errorCode").isEqualTo("FORBIDDEN_INTERNAL_ROUTE");
    }
}
