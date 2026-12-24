package com.insureflow.policy.controller;

import com.insureflow.policy.dto.request.PolicyVerificationRequest;
import com.insureflow.policy.dto.request.RecordUsageRequest;
import com.insureflow.policy.dto.response.PolicyEligibilityResponse;
import com.insureflow.policy.dto.response.PolicyResponse;
import com.insureflow.policy.dto.response.PolicyUsageResponse;
import com.insureflow.policy.enums.IncidentType;
import com.insureflow.policy.service.PolicyService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

// Internal endpoints consumed by Claim Service and Review Service via OpenFeign.
@RestController
@RequestMapping("/internal/policies")
public class InternalPolicyController {

    private final PolicyService policyService;

    public InternalPolicyController(PolicyService policyService) {
        this.policyService = policyService;
    }

    @GetMapping("/{policyId}")
    public ResponseEntity<PolicyResponse> getPolicyInternal(@PathVariable String policyId) {
        return ResponseEntity.ok(policyService.getPolicyInternal(policyId));
    }

    @GetMapping("/{policyId}/eligibility")
    public ResponseEntity<PolicyEligibilityResponse> checkEligibilityInternal(
            @PathVariable String policyId,
            @RequestParam String customerId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate incidentDate,
            @RequestParam(defaultValue = "ACCIDENT") IncidentType incidentType,
            @RequestParam BigDecimal requestedAmount) {
        return ResponseEntity.ok(policyService.checkEligibility(
                policyId, customerId, incidentDate, incidentType, requestedAmount));
    }

    @PostMapping("/{policyId}/verification")
    public ResponseEntity<Map<String, String>> recordVerification(
            @PathVariable String policyId,
            @Valid @RequestBody PolicyVerificationRequest request) {
        policyService.recordVerification(policyId, request);
        return ResponseEntity.ok(Map.of("message", "Policy verification recorded."));
    }

    @PostMapping("/{policyId}/usage")
    public ResponseEntity<PolicyUsageResponse> recordUsage(
            @PathVariable String policyId,
            @Valid @RequestBody RecordUsageRequest request) {
        return ResponseEntity.ok(policyService.recordUsage(policyId, request));
    }
}
