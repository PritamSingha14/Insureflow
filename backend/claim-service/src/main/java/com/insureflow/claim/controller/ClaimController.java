package com.insureflow.claim.controller;

import com.insureflow.claim.dto.request.CreateClaimRequest;
import com.insureflow.claim.dto.response.ClaimResponse;
import com.insureflow.claim.dto.response.ClaimStatusHistoryResponse;
import com.insureflow.claim.dto.response.ClaimTrackingResponse;
import com.insureflow.claim.dto.response.OfficerDashboardSummaryResponse;
import com.insureflow.claim.dto.response.PagedResponse;
import com.insureflow.claim.exception.ApiException;
import com.insureflow.claim.service.ClaimService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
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

import java.util.List;

@RestController
@RequestMapping("/api/claims")
public class ClaimController {

    private final ClaimService claimService;

    public ClaimController(ClaimService claimService) {
        this.claimService = claimService;
    }

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ClaimResponse> createClaim(@Valid @RequestBody CreateClaimRequest request,
                                                     Authentication authentication) {
        // Customer ID is always derived from the authenticated session, never trusted from request body
        ClaimResponse created = claimService.createClaim(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/{claimId}/submit")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ClaimResponse> submitDraft(@PathVariable String claimId,
                                                     Authentication authentication) {
        return ResponseEntity.ok(claimService.submitDraftClaim(claimId, authentication.getName()));
    }

    @GetMapping("/{claimId}")
    public ResponseEntity<ClaimResponse> getClaim(@PathVariable String claimId, Authentication authentication) {
        boolean privileged = hasPrivilegedRole(authentication);
        return ResponseEntity.ok(claimService.getClaim(claimId, authentication.getName(), privileged));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<PagedResponse<ClaimResponse>> getCustomerClaims(
            @PathVariable String customerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {
        boolean privileged = hasPrivilegedRole(authentication);
        if (!privileged && !authentication.getName().equals(customerId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You can only view your own claims.");
        }
        return ResponseEntity.ok(claimService.getCustomerClaims(
                customerId, PageRequest.of(page, size, Sort.by("createdAt").descending())));
    }

    @GetMapping("/{claimId}/tracking")
    public ResponseEntity<ClaimTrackingResponse> getTracking(@PathVariable String claimId,
                                                             Authentication authentication) {
        boolean privileged = hasPrivilegedRole(authentication);
        return ResponseEntity.ok(claimService.getTracking(claimId, authentication.getName(), privileged));
    }

    @GetMapping("/{claimId}/history")
    public ResponseEntity<List<ClaimStatusHistoryResponse>> getHistory(@PathVariable String claimId,
                                                                       Authentication authentication) {
        boolean privileged = hasPrivilegedRole(authentication);
        claimService.getClaim(claimId, authentication.getName(), privileged);
        return ResponseEntity.ok(claimService.getStatusHistory(claimId));
    }

    @GetMapping("/officer/pending")
    @PreAuthorize("hasAnyRole('REVIEW_OFFICER', 'ADMIN')")
    public ResponseEntity<PagedResponse<ClaimResponse>> getPendingClaims(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(claimService.getPendingClaims(
                PageRequest.of(page, size, Sort.by("createdAt").ascending())));
    }

    @GetMapping("/officer/dashboard")
    @PreAuthorize("hasAnyRole('REVIEW_OFFICER', 'ADMIN')")
    public ResponseEntity<OfficerDashboardSummaryResponse> getOfficerDashboard() {
        return ResponseEntity.ok(claimService.getDashboardSummary());
    }

    private boolean hasPrivilegedRole(Authentication auth) {
        return auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_REVIEW_OFFICER".equals(a.getAuthority())
                        || "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
