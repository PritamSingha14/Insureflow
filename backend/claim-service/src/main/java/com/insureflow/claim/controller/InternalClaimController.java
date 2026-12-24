package com.insureflow.claim.controller;

import com.insureflow.claim.dto.request.ApprovalUpdateRequest;
import com.insureflow.claim.dto.request.PaymentStatusUpdateRequest;
import com.insureflow.claim.dto.request.StageStatusUpdateRequest;
import com.insureflow.claim.dto.response.ClaimResponse;
import com.insureflow.claim.dto.response.ClaimStatusHistoryResponse;
import com.insureflow.claim.dto.response.OfficerDashboardSummaryResponse;
import com.insureflow.claim.dto.response.PagedResponse;
import com.insureflow.claim.service.ClaimService;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Internal endpoints consumed by Document Service, Review Service, and Payment Service via OpenFeign.
@RestController
@RequestMapping("/internal/claims")
public class InternalClaimController {

    private final ClaimService claimService;

    public InternalClaimController(ClaimService claimService) {
        this.claimService = claimService;
    }

    @GetMapping("/{claimId}")
    public ResponseEntity<ClaimResponse> getClaimInternal(@PathVariable String claimId) {
        return ResponseEntity.ok(claimService.getClaimInternal(claimId));
    }

    @GetMapping("/{claimId}/history")
    public ResponseEntity<List<ClaimStatusHistoryResponse>> getHistoryInternal(@PathVariable String claimId) {
        return ResponseEntity.ok(claimService.getStatusHistory(claimId));
    }

    @GetMapping("/pending")
    public ResponseEntity<PagedResponse<ClaimResponse>> getPendingInternal(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(claimService.getPendingClaims(
                PageRequest.of(page, size, Sort.by("createdAt").ascending())));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<OfficerDashboardSummaryResponse> getDashboardInternal() {
        return ResponseEntity.ok(claimService.getDashboardSummary());
    }

    @PatchMapping("/{claimId}/status")
    public ResponseEntity<ClaimResponse> updateStageStatus(
            @PathVariable String claimId,
            @Valid @RequestBody StageStatusUpdateRequest request) {
        return ResponseEntity.ok(claimService.updateStageStatus(claimId, request));
    }

    @PutMapping("/{claimId}/approval")
    public ResponseEntity<ClaimResponse> recordApproval(
            @PathVariable String claimId,
            @Valid @RequestBody ApprovalUpdateRequest request) {
        return ResponseEntity.ok(claimService.recordApproval(claimId, request));
    }

    @PutMapping("/{claimId}/payment-status")
    public ResponseEntity<ClaimResponse> updatePaymentStatus(
            @PathVariable String claimId,
            @Valid @RequestBody PaymentStatusUpdateRequest request) {
        return ResponseEntity.ok(claimService.updatePaymentStatus(claimId, request));
    }

    @PostMapping("/{claimId}/documents-uploaded")
    public ResponseEntity<ClaimResponse> notifyDocumentsUploaded(
            @PathVariable String claimId,
            @RequestParam String customerId) {
        return ResponseEntity.ok(claimService.notifyDocumentsUploaded(claimId, customerId));
    }
}
