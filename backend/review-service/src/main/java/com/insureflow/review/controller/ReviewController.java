package com.insureflow.review.controller;

import com.insureflow.review.dto.request.ApprovalDecisionRequest;
import com.insureflow.review.dto.request.AssignClaimRequest;
import com.insureflow.review.dto.request.DocumentReviewRequest;
import com.insureflow.review.dto.request.PolicyReviewRequest;
import com.insureflow.review.dto.response.ClaimDto;
import com.insureflow.review.dto.response.OfficerDashboardDto;
import com.insureflow.review.dto.response.PagedResponse;
import com.insureflow.review.dto.response.ReviewAggregationResponse;
import com.insureflow.review.dto.response.ReviewAssignmentResponse;
import com.insureflow.review.dto.response.ReviewDecisionResponse;
import com.insureflow.review.service.ReviewService;
import jakarta.validation.Valid;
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

// Officer portal endpoints protected by REVIEW_OFFICER / ADMIN roles.
@RestController
@RequestMapping("/api/reviews")
@PreAuthorize("hasAnyRole('REVIEW_OFFICER', 'ADMIN')")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<OfficerDashboardDto> getDashboard() {
        return ResponseEntity.ok(reviewService.getDashboardSummary());
    }

    @GetMapping("/pending")
    public ResponseEntity<PagedResponse<ClaimDto>> getPendingClaims(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(reviewService.getPendingClaims(page, size));
    }

    @GetMapping("/{claimId}")
    public ResponseEntity<ReviewAggregationResponse> getClaimReviewDetails(@PathVariable String claimId) {
        return ResponseEntity.ok(reviewService.getClaimReviewDetails(claimId));
    }

    @PostMapping("/{claimId}/policy")
    public ResponseEntity<ReviewDecisionResponse> reviewPolicy(
            @PathVariable String claimId,
            @Valid @RequestBody PolicyReviewRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(reviewService.reviewPolicy(claimId, authentication.getName(), request));
    }

    @PostMapping("/{claimId}/documents")
    public ResponseEntity<ReviewDecisionResponse> reviewDocuments(
            @PathVariable String claimId,
            @Valid @RequestBody DocumentReviewRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(reviewService.reviewDocuments(claimId, authentication.getName(), request));
    }

    @PostMapping("/{claimId}/approval")
    public ResponseEntity<ReviewDecisionResponse> approveOrReject(
            @PathVariable String claimId,
            @Valid @RequestBody ApprovalDecisionRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(reviewService.approveOrRejectClaim(claimId, authentication.getName(), request));
    }

    @PostMapping("/{claimId}/retry-payment-initiation")
    public ResponseEntity<ReviewDecisionResponse> retryPaymentInitiation(
            @PathVariable String claimId,
            Authentication authentication) {
        return ResponseEntity.ok(reviewService.retryPaymentInitiation(claimId, authentication.getName()));
    }

    @GetMapping("/{claimId}/history")
    public ResponseEntity<List<ReviewDecisionResponse>> getHistory(@PathVariable String claimId) {
        return ResponseEntity.ok(reviewService.getReviewHistory(claimId));
    }

    @GetMapping("/assignments")
    public ResponseEntity<List<ReviewAssignmentResponse>> getMyAssignments(Authentication authentication) {
        return ResponseEntity.ok(reviewService.getMyAssignments(authentication.getName()));
    }

    @PostMapping("/{claimId}/assign")
    public ResponseEntity<ReviewAssignmentResponse> assignClaim(
            @PathVariable String claimId,
            @RequestBody(required = false) AssignClaimRequest request,
            Authentication authentication) {
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        String targetOfficer = (isAdmin && request != null && request.getOfficerId() != null
                && !request.getOfficerId().isBlank())
                ? request.getOfficerId()
                : authentication.getName();
        return ResponseEntity.ok(reviewService.assignClaim(claimId, targetOfficer));
    }
}
