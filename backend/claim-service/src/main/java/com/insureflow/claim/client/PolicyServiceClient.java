package com.insureflow.claim.client;

import com.insureflow.claim.dto.response.PolicyEligibilityDto;
import com.insureflow.claim.enums.IncidentType;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import java.math.BigDecimal;
import java.time.LocalDate;

// Discovers POLICY-SERVICE through Eureka and load balances via Spring Cloud LoadBalancer.
@FeignClient(name = "POLICY-SERVICE", configuration = FeignClientConfig.class)
public interface PolicyServiceClient {

    @GetMapping("/internal/policies/{policyId}/eligibility")
    PolicyEligibilityDto checkEligibility(
            @PathVariable("policyId") String policyId,
            @RequestParam("customerId") String customerId,
            @RequestParam("incidentDate") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate incidentDate,
            @RequestParam("incidentType") IncidentType incidentType,
            @RequestParam("requestedAmount") BigDecimal requestedAmount);
}
