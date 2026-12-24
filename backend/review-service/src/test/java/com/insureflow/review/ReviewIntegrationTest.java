package com.insureflow.review;

import com.insureflow.review.client.ClaimServiceClient;
import com.insureflow.review.client.DocumentServiceClient;
import com.insureflow.review.client.PaymentServiceClient;
import com.insureflow.review.client.PolicyServiceClient;
import com.insureflow.review.dto.response.ClaimDto;
import com.insureflow.review.dto.response.DocumentDto;
import com.insureflow.review.dto.response.OfficerDashboardDto;
import com.insureflow.review.dto.response.PolicyDto;
import feign.FeignException;
import feign.Request;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.is;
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
class ReviewIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private StringRedisTemplate stringRedisTemplate;

    @MockitoBean
    private ClaimServiceClient claimServiceClient;

    @MockitoBean
    private PolicyServiceClient policyServiceClient;

    @MockitoBean
    private DocumentServiceClient documentServiceClient;

    @MockitoBean
    private PaymentServiceClient paymentServiceClient;

    @Test
    @WithMockUser(username = "USR101", roles = "CUSTOMER")
    void customerIsDeniedAccessToOfficerReviewEndpoints() throws Exception {
        mockMvc.perform(get("/api/reviews/dashboard"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode", is("ACCESS_DENIED")));
    }

    @Test
    @WithMockUser(username = "OFF101", roles = "REVIEW_OFFICER")
    void officerApprovalPreservesApprovalWhenPaymentServiceIsUnavailable() throws Exception {
        ClaimDto claim = new ClaimDto();
        claim.setId("claim-1");
        claim.setClaimNumber("CLM-2026-000001");
        claim.setCustomerId("USR101");
        claim.setPolicyId("POL1001");
        claim.setRequestedAmount(new BigDecimal("60000.00"));
        claim.setPolicyStatus("VERIFIED");
        claim.setDocumentStatus("VERIFIED");
        claim.setApprovalStatus("UNDER_REVIEW");
        claim.setOverallStatus("IN_REVIEW");

        PolicyDto policy = new PolicyDto();
        policy.setId("POL1001");
        policy.setAvailableCoverageAmount(new BigDecimal("400000.00"));

        when(claimServiceClient.getClaimInternal("CLM-2026-000001")).thenReturn(claim);
        when(policyServiceClient.getPolicyInternal("POL1001")).thenReturn(policy);
        when(policyServiceClient.recordUsage(eq("POL1001"), any())).thenReturn(Map.of("usageId", "USG-1"));
        when(claimServiceClient.recordApproval(eq("claim-1"), any())).thenReturn(claim);

        Request dummyReq = Request.create(Request.HttpMethod.POST, "/internal/payments",
                Map.of(), null, StandardCharsets.UTF_8, null);
        when(paymentServiceClient.createPayment(any()))
                .thenThrow(new FeignException.ServiceUnavailable("Payment service down", dummyReq, null, null));

        mockMvc.perform(post("/api/reviews/CLM-2026-000001/approval")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "decision": "APPROVED",
                                  "approvedAmount": 50000,
                                  "remarks": "Claim approved after verification."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.decision", is("APPROVED")))
                .andExpect(jsonPath("$.approvedAmount", is(50000)))
                .andExpect(jsonPath("$.paymentInitiationPending", is(true)));
    }

    @Test
    @WithMockUser(username = "OFF101", roles = "REVIEW_OFFICER")
    void officerDashboardFallsBackToClaimServiceWhenRedisIsUnavailable() throws Exception {
        OfficerDashboardDto summary = new OfficerDashboardDto();
        summary.setPendingClaimsCount(3);
        summary.setPolicyPendingCount(1);
        summary.setDocumentPendingCount(1);
        summary.setApprovalPendingCount(1);
        when(claimServiceClient.getDashboardInternal()).thenReturn(summary);
        when(documentServiceClient.listClaimDocumentsInternal(any())).thenReturn(List.of(new DocumentDto()));

        mockMvc.perform(get("/api/reviews/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pendingClaimsCount", is(3)));
    }
}
