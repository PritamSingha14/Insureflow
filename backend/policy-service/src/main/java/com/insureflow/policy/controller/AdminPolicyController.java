package com.insureflow.policy.controller;

import com.insureflow.policy.dto.request.UpdatePolicyStatusRequest;
import com.insureflow.policy.dto.response.PagedResponse;
import com.insureflow.policy.dto.response.PolicyResponse;
import com.insureflow.policy.service.PolicyService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/policies")
@PreAuthorize("hasRole('ADMIN')")
public class AdminPolicyController {

    private final PolicyService policyService;

    public AdminPolicyController(PolicyService policyService) {
        this.policyService = policyService;
    }

    @GetMapping
    public ResponseEntity<PagedResponse<PolicyResponse>> listPolicies(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(policyService.listAllPolicies(
                PageRequest.of(page, size, Sort.by("createdAt").descending())));
    }

    @PatchMapping("/{policyId}/status")
    public ResponseEntity<PolicyResponse> updateStatus(
            @PathVariable String policyId,
            @Valid @RequestBody UpdatePolicyStatusRequest request) {
        return ResponseEntity.ok(policyService.updatePolicyStatus(policyId, request.getStatus()));
    }
}
