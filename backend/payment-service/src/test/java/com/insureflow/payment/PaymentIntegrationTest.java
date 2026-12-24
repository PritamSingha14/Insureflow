package com.insureflow.payment;

import com.insureflow.payment.client.ClaimServiceClient;
import feign.FeignException;
import feign.Request;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PaymentIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ClaimServiceClient claimServiceClient;

    @Test
    @WithMockUser(username = "OFF101", roles = "REVIEW_OFFICER")
    void idempotentCreationFailureRetryAndDuplicateProtection() throws Exception {
        String createBody = """
                {
                  "claimId": "claim-id-1",
                  "claimNumber": "CLM-2026-000001",
                  "customerId": "USR101",
                  "approvedAmount": 50000,
                  "currency": "INR",
                  "idempotencyKey": "PAY-INIT-claim-id-1"
                }
                """;

        // 1. Create payment twice -> returns identical paymentReference (no duplicate record)
        MvcResult first = mockMvc.perform(post("/internal/payments")
                        .header("X-Internal-Service-Token", "insureflow-dev-internal-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus", is("READY")))
                .andReturn();

        MvcResult second = mockMvc.perform(post("/internal/payments")
                        .header("X-Internal-Service-Token", "insureflow-dev-internal-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isOk())
                .andReturn();

        String ref1 = first.getResponse().getContentAsString().replaceAll(".*\"paymentReference\":\"([^\"]+)\".*", "$1");
        String ref2 = second.getResponse().getContentAsString().replaceAll(".*\"paymentReference\":\"([^\"]+)\".*", "$1");
        assertEquals(ref1, ref2);

        when(claimServiceClient.updatePaymentStatus(eq("claim-id-1"), any())).thenReturn(Map.of("status", "OK"));

        // 2. Simulate failed payment attempt
        mockMvc.perform(post("/api/payments/" + ref1 + "/process")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"simulateFailure":true,"failureReason":"Bank timeout"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus", is("FAILED")))
                .andExpect(jsonPath("$.attempts", hasSize(1)));

        // 3. Retry succeeds on the SAME payment record (attempt #2)
        mockMvc.perform(post("/api/payments/" + ref1 + "/retry")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"simulateFailure":false}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus", is("COMPLETED")))
                .andExpect(jsonPath("$.attempts", hasSize(2)));

        // 4. Duplicate process request on COMPLETED payment is blocked (409 Conflict)
        mockMvc.perform(post("/api/payments/" + ref1 + "/process"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode", is("PAYMENT_ALREADY_PROCESSED")));
    }

    @Test
    @WithMockUser(username = "OFF101", roles = "REVIEW_OFFICER")
    void preservesCompletedPaymentWhenClaimServiceUnavailable() throws Exception {
        mockMvc.perform(post("/internal/payments")
                        .header("X-Internal-Service-Token", "insureflow-dev-internal-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "claimId": "claim-id-2",
                                  "claimNumber": "CLM-2026-000002",
                                  "customerId": "USR101",
                                  "approvedAmount": 25000,
                                  "currency": "INR"
                                }
                                """))
                .andExpect(status().isOk());

        Request dummyReq = Request.create(Request.HttpMethod.PUT, "/internal/claims/claim-id-2/payment-status",
                Map.of(), null, StandardCharsets.UTF_8, null);
        when(claimServiceClient.updatePaymentStatus(eq("claim-id-2"), any()))
                .thenThrow(new FeignException.ServiceUnavailable("Claim down", dummyReq, null, null));

        MvcResult payRes = mockMvc.perform(get("/api/payments/claim/claim-id-2")).andReturn();
        String payRef = payRes.getResponse().getContentAsString().replaceAll(".*\"paymentReference\":\"([^\"]+)\".*", "$1");

        mockMvc.perform(post("/api/payments/" + payRef + "/process"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus", is("COMPLETED")))
                .andExpect(jsonPath("$.claimSyncPending", is(true)));
    }

    @Test
    @WithMockUser(username = "USR999", roles = "CUSTOMER")
    void unauthorizedCustomerCannotViewAnotherCustomersPayment() throws Exception {
        mockMvc.perform(post("/internal/payments")
                        .header("X-Internal-Service-Token", "insureflow-dev-internal-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "claimId": "claim-id-3",
                                  "claimNumber": "CLM-2026-000003",
                                  "customerId": "USR101",
                                  "approvedAmount": 10000,
                                  "currency": "INR"
                                }
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/payments/claim/claim-id-3"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode", is("ACCESS_DENIED")));
    }
}
