package com.insureflow.policy.controller;

import com.insureflow.policy.dto.request.CreatePolicyRequest;
import com.insureflow.policy.dto.response.PagedResponse;
import com.insureflow.policy.dto.response.PolicyEligibilityResponse;
import com.insureflow.policy.dto.response.PolicyResponse;
import com.insureflow.policy.enums.IncidentType;
import com.insureflow.policy.exception.ApiException;
import com.insureflow.policy.service.PolicyService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/policies")
public class PolicyController {

    private final PolicyService policyService;

    public PolicyController(PolicyService policyService) {
        this.policyService = policyService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PolicyResponse> createPolicy(@Valid @RequestBody CreatePolicyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(policyService.createPolicy(request));
    }

    @GetMapping("/{policyId}")
    public ResponseEntity<PolicyResponse> getPolicy(@PathVariable String policyId, Authentication authentication) {
        boolean privileged = hasRole(authentication, "ROLE_REVIEW_OFFICER") || hasRole(authentication, "ROLE_ADMIN");
        return ResponseEntity.ok(policyService.getPolicy(policyId, authentication.getName(), privileged));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<PagedResponse<PolicyResponse>> getPoliciesByCustomer(
            @PathVariable String customerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {
        boolean privileged = hasRole(authentication, "ROLE_REVIEW_OFFICER") || hasRole(authentication, "ROLE_ADMIN");
        // Customers can only list their own registered policies
        if (!privileged && !authentication.getName().equals(customerId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "Customers can only view their own policies.");
        }
        return ResponseEntity.ok(policyService.getPoliciesByCustomer(
                customerId, PageRequest.of(page, size, Sort.by("createdAt").descending())));
    }

    @GetMapping("/{policyId}/eligibility")
    public ResponseEntity<PolicyEligibilityResponse> checkEligibility(
            @PathVariable String policyId,
            @RequestParam(required = false) String customerId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate incidentDate,
            @RequestParam(defaultValue = "ACCIDENT") IncidentType incidentType,
            @RequestParam BigDecimal requestedAmount,
            Authentication authentication) {
        boolean privileged = hasRole(authentication, "ROLE_REVIEW_OFFICER") || hasRole(authentication, "ROLE_ADMIN");
        String effectiveCustomerId = (privileged && customerId != null && !customerId.isBlank())
                ? customerId
                : authentication.getName();

        return ResponseEntity.ok(policyService.checkEligibility(
                policyId, effectiveCustomerId, incidentDate, incidentType, requestedAmount));
    }

    private boolean hasRole(Authentication auth, String role) {
        return auth.getAuthorities().stream().anyMatch(a -> role.equals(a.getAuthority()));
    }
}
