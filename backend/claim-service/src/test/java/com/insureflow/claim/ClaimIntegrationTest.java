package com.insureflow.claim;

import com.insureflow.claim.client.PolicyServiceClient;
import com.insureflow.claim.dto.response.PolicyEligibilityDto;
import com.insureflow.claim.enums.IncidentType;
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

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Map;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.startsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ClaimIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PolicyServiceClient policyServiceClient;

    @Test
    @WithMockUser(username = "USR101", roles = "CUSTOMER")
    void createClaimAndTrackStagesAndBlockOtherCustomers() throws Exception {
        PolicyEligibilityDto eligible = new PolicyEligibilityDto();
        eligible.setPolicyId("POL1001");
        eligible.setPolicyNumber("POL1001");
        eligible.setCustomerId("USR101");
        eligible.setEligible(true);
        eligible.setReasonCode("ELIGIBLE");
        eligible.setAvailableCoverage(new BigDecimal("400000.00"));

        when(policyServiceClient.checkEligibility(
                eq("POL1001"), eq("USR101"), any(LocalDate.class), eq(IncidentType.ACCIDENT), eq(new BigDecimal("60000"))))
                .thenReturn(eligible);

        String claimBody = """
                {
                  "policyId": "POL1001",
                  "incidentDate": "2026-12-01",
                  "incidentDescription": "Vehicle damaged in an accident.",
                  "requestedAmount": 60000
                }
                """;

        MvcResult createdResult = mockMvc.perform(post("/api/claims")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(claimBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.claimNumber", startsWith("CLM-")))
                .andExpect(jsonPath("$.overallStatus", is("SUBMITTED")))
                .andExpect(jsonPath("$.paymentStatus", is("LOCKED")))
                .andReturn();

        String json = createdResult.getResponse().getContentAsString();
        String claimNumber = json.replaceAll(".*\"claimNumber\":\"([^\"]+)\".*", "$1");

        // Customer can view consolidated 4-stage tracking
        mockMvc.perform(get("/api/claims/" + claimNumber + "/tracking"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.claimNumber", is(claimNumber)))
                .andExpect(jsonPath("$.stages.policyVerification.status", is("PENDING")))
                .andExpect(jsonPath("$.stages.payment.status", is("LOCKED")));

        // Verify internal stage transitions -> policy VERIFIED -> document VERIFIED -> approval APPROVED -> payment COMPLETED
        mockMvc.perform(patch("/internal/claims/" + claimNumber + "/status")
                        .header("X-Internal-Service-Token", "insureflow-dev-internal-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"stage":"POLICY","newStatus":"VERIFIED","changedBy":"OFF101","remarks":"Policy verified"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/internal/claims/" + claimNumber + "/status")
                        .header("X-Internal-Service-Token", "insureflow-dev-internal-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"stage":"DOCUMENT","newStatus":"VERIFIED","changedBy":"OFF101","remarks":"All docs accepted"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(put("/internal/claims/" + claimNumber + "/approval")
                        .header("X-Internal-Service-Token", "insureflow-dev-internal-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"approvalStatus":"APPROVED","approvedAmount":50000,"officerId":"OFF101","remarks":"Claim approved"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus", is("READY")));

        mockMvc.perform(put("/internal/claims/" + claimNumber + "/payment-status")
                        .header("X-Internal-Service-Token", "insureflow-dev-internal-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"paymentStatus":"COMPLETED","paymentReference":"PAY-2026-000001","updatedBy":"PAYMENT-SERVICE","remarks":"Settled"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overallStatus", is("SETTLED")));

        mockMvc.perform(get("/api/claims/" + claimNumber + "/tracking"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overallStatus", is("SETTLED")))
                .andExpect(jsonPath("$.stages.payment.paymentReference", is("PAY-2026-000001")));
    }

    @Test
    @WithMockUser(username = "USR101", roles = "CUSTOMER")
    void handlesPolicyServiceUnavailableGracefully() throws Exception {
        Request dummyReq = Request.create(Request.HttpMethod.GET, "/internal/policies/POL1001/eligibility",
                Map.of(), null, StandardCharsets.UTF_8, null);
        when(policyServiceClient.checkEligibility(any(), any(), any(), any(), any()))
                .thenThrow(new FeignException.ServiceUnavailable("Policy down", dummyReq, null, null));

        mockMvc.perform(post("/api/claims")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "policyId": "POL1001",
                                  "incidentDate": "2026-12-01",
                                  "incidentDescription": "Vehicle damaged in accident.",
                                  "requestedAmount": 60000
                                }
                                """))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.errorCode", is("EXTERNAL_SERVICE_UNAVAILABLE")));
    }

    @Test
    @WithMockUser(username = "USR999", roles = "CUSTOMER")
    void customerCannotAccessAnotherCustomersClaimsList() throws Exception {
        mockMvc.perform(get("/api/claims/customer/USR101"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode", is("ACCESS_DENIED")));
    }
}
