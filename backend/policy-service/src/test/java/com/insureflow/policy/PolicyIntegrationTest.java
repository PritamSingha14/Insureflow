package com.insureflow.policy;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PolicyIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    @WithMockUser(username = "USR101", roles = "CUSTOMER")
    void customerCanViewOwnSeededPolicyAndCheckEligibility() throws Exception {
        mockMvc.perform(get("/api/policies/POL1001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.policyNumber", is("POL1001")))
                .andExpect(jsonPath("$.availableCoverageAmount", is(400000.0)));

        mockMvc.perform(get("/api/policies/POL1001/eligibility")
                        .param("incidentDate", "2026-12-01")
                        .param("incidentType", "ACCIDENT")
                        .param("requestedAmount", "60000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.eligible", is(true)))
                .andExpect(jsonPath("$.reasonCode", is("ELIGIBLE")));
    }

    @Test
    @WithMockUser(username = "USR999", roles = "CUSTOMER")
    void unauthorizedCustomerCannotViewOtherCustomerPolicy() throws Exception {
        mockMvc.perform(get("/api/policies/POL1001"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode", is("ACCESS_DENIED")));
    }

    @Test
    void internalUsageEndpointRequiresTokenAndDeductsCoverage() throws Exception {
        String usageBody = """
                {
                  "claimId": "CLM-2026-000001",
                  "approvedAmount": 50000
                }
                """;

        // Without internal token -> 403
        mockMvc.perform(post("/internal/policies/POL1001/usage")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(usageBody))
                .andExpect(status().isForbidden());

        // With valid internal token -> deducts 50,000 leaving 350,000
        mockMvc.perform(post("/internal/policies/POL1001/usage")
                        .header("X-Internal-Service-Token", "insureflow-dev-internal-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(usageBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.remainingCoverage", is(350000.0)));
    }
}
