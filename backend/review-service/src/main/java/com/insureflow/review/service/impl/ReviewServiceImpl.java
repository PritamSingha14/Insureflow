package com.insureflow.review.service.impl;

import com.insureflow.review.client.ClaimServiceClient;
import com.insureflow.review.client.DocumentServiceClient;
import com.insureflow.review.client.PaymentServiceClient;
import com.insureflow.review.client.PolicyServiceClient;
import com.insureflow.review.dto.request.ApprovalDecisionRequest;
import com.insureflow.review.dto.request.DocumentReviewRequest;
import com.insureflow.review.dto.request.PolicyReviewRequest;
import com.insureflow.review.dto.response.ClaimDto;
import com.insureflow.review.dto.response.DocumentDto;
import com.insureflow.review.dto.response.OfficerDashboardDto;
import com.insureflow.review.dto.response.PagedResponse;
import com.insureflow.review.dto.response.PaymentDto;
import com.insureflow.review.dto.response.PolicyDto;
import com.insureflow.review.dto.response.ReviewAggregationResponse;
import com.insureflow.review.dto.response.ReviewAssignmentResponse;
import com.insureflow.review.dto.response.ReviewDecisionResponse;
import com.insureflow.review.entity.ReviewAssignment;
import com.insureflow.review.entity.ReviewDecision;
import com.insureflow.review.enums.AssignmentStatus;
import com.insureflow.review.enums.ReviewDecisionType;
import com.insureflow.review.enums.ReviewStage;
import com.insureflow.review.exception.ApiException;
import com.insureflow.review.mapper.ReviewMapper;
import com.insureflow.review.repository.ReviewAssignmentRepository;
import com.insureflow.review.repository.ReviewDecisionRepository;
import com.insureflow.review.service.DashboardCacheService;
import com.insureflow.review.service.ReviewService;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// Orchestrates officer verification, approval, coverage usage, and resilient payment initiation.
@Service
public class ReviewServiceImpl implements ReviewService {

    private static final Logger log = LoggerFactory.getLogger(ReviewServiceImpl.class);

    private final ReviewAssignmentRepository assignmentRepository;
    private final ReviewDecisionRepository decisionRepository;
    private final ClaimServiceClient claimServiceClient;
    private final PolicyServiceClient policyServiceClient;
    private final DocumentServiceClient documentServiceClient;
    private final PaymentServiceClient paymentServiceClient;
    private final DashboardCacheService dashboardCacheService;
    private final ReviewMapper reviewMapper;

    public ReviewServiceImpl(ReviewAssignmentRepository assignmentRepository,
                             ReviewDecisionRepository decisionRepository,
                             ClaimServiceClient claimServiceClient,
                             PolicyServiceClient policyServiceClient,
                             DocumentServiceClient documentServiceClient,
                             PaymentServiceClient paymentServiceClient,
                             DashboardCacheService dashboardCacheService,
                             ReviewMapper reviewMapper) {
        this.assignmentRepository = assignmentRepository;
        this.decisionRepository = decisionRepository;
        this.claimServiceClient = claimServiceClient;
        this.policyServiceClient = policyServiceClient;
        this.documentServiceClient = documentServiceClient;
        this.paymentServiceClient = paymentServiceClient;
        this.dashboardCacheService = dashboardCacheService;
        this.reviewMapper = reviewMapper;
    }

    @Override
    public OfficerDashboardDto getDashboardSummary() {
        return dashboardCacheService.getDashboardSummary();
    }

    @Override
    public PagedResponse<ClaimDto> getPendingClaims(int page, int size) {
        try {
            return claimServiceClient.getPendingInternal(page, size);
        } catch (FeignException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Claim Service is temporarily unavailable.");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ReviewAggregationResponse getClaimReviewDetails(String claimIdOrNumber) {
        ClaimDto claim = fetchClaimOrThrow(claimIdOrNumber);
        PolicyDto policy = fetchPolicyOrThrow(claim.getPolicyId());

        List<DocumentDto> documents;
        try {
            documents = documentServiceClient.listClaimDocumentsInternal(claim.getId());
        } catch (FeignException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Document Service is temporarily unavailable.");
        }

        List<ReviewDecisionResponse> history = decisionRepository.findByClaimIdOrderByCreatedAtAsc(claim.getId())
                .stream()
                .map(reviewMapper::toDecisionResponse)
                .toList();

        ReviewAssignmentResponse assignment = assignmentRepository.findByClaimId(claim.getId())
                .map(reviewMapper::toAssignmentResponse)
                .orElse(null);

        ReviewAggregationResponse response = new ReviewAggregationResponse();
        response.setClaim(claim);
        response.setPolicy(policy);
        response.setDocuments(documents);
        response.setReviewHistory(history);
        response.setAssignment(assignment);
        return response;
    }

    @Override
    @Transactional
    public ReviewDecisionResponse reviewPolicy(String claimIdOrNumber, String officerId, PolicyReviewRequest request) {
        if (request.getDecision() != ReviewDecisionType.VERIFIED && request.getDecision() != ReviewDecisionType.REJECTED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REVIEW_DECISION",
                    "Policy decision must be VERIFIED or REJECTED.");
        }
        if (request.getDecision() == ReviewDecisionType.REJECTED
                && (request.getRemarks() == null || request.getRemarks().isBlank())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "REMARKS_REQUIRED",
                    "Remarks are mandatory when rejecting a policy.");
        }

        ClaimDto claim = fetchClaimOrThrow(claimIdOrNumber);
        if (!"PENDING".equals(claim.getPolicyStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Policy verification is already completed for this claim.");
        }

        // 1. Record formal policy verification inside Policy Service
        boolean verified = request.getDecision() == ReviewDecisionType.VERIFIED;
        try {
            policyServiceClient.recordVerification(claim.getPolicyId(), Map.of(
                    "claimId", claim.getId(),
                    "officerId", officerId,
                    "verified", verified,
                    "remarks", request.getRemarks() != null ? request.getRemarks() : ""));
        } catch (FeignException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Policy Service is temporarily unavailable.");
        }

        // 2. Update Claim Service stage status
        updateClaimStage(claim.getId(), "POLICY", request.getDecision().name(), officerId, request.getRemarks());

        // 3. Persist officer decision locally and invalidate dashboard cache
        ReviewDecision decision = new ReviewDecision();
        decision.setClaimId(claim.getId());
        decision.setOfficerId(officerId);
        decision.setStage(ReviewStage.POLICY_VERIFICATION);
        decision.setDecision(request.getDecision());
        decision.setRemarks(request.getRemarks());
        ReviewDecision saved = decisionRepository.save(decision);

        dashboardCacheService.invalidateDashboardCache();
        return reviewMapper.toDecisionResponse(saved);
    }

    @Override
    @Transactional
    public ReviewDecisionResponse reviewDocuments(String claimIdOrNumber, String officerId, DocumentReviewRequest request) {
        if (request.getDecision() != ReviewDecisionType.VERIFIED
                && request.getDecision() != ReviewDecisionType.MORE_DOCUMENTS_REQUIRED
                && request.getDecision() != ReviewDecisionType.REJECTED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REVIEW_DECISION",
                    "Document decision must be VERIFIED, MORE_DOCUMENTS_REQUIRED, or REJECTED.");
        }
        if ((request.getDecision() == ReviewDecisionType.REJECTED
                || request.getDecision() == ReviewDecisionType.MORE_DOCUMENTS_REQUIRED)
                && (request.getRemarks() == null || request.getRemarks().isBlank())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "REMARKS_REQUIRED",
                    "Remarks are mandatory when rejecting documents or requesting additional documents.");
        }

        ClaimDto claim = fetchClaimOrThrow(claimIdOrNumber);
        if ("REJECTED".equals(claim.getOverallStatus()) || "SETTLED".equals(claim.getOverallStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Claim is already closed.");
        }

        List<DocumentDto> docs;
        try {
            docs = documentServiceClient.listClaimDocumentsInternal(claim.getId());
        } catch (FeignException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Document Service is temporarily unavailable.");
        }

        if (request.getDecision() == ReviewDecisionType.VERIFIED && (docs == null || docs.isEmpty())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MISSING_DOCUMENTS",
                    "Cannot verify documents when no documents have been uploaded.");
        }

        // Update document verification records inside Document Service
        if (docs != null) {
            for (DocumentDto doc : docs) {
                try {
                    documentServiceClient.verifyDocument(doc.getId(), Map.of(
                            "officerId", officerId,
                            "status", request.getDecision().name(),
                            "remarks", request.getRemarks() != null ? request.getRemarks() : ""));
                } catch (FeignException ex) {
                    log.warn("Failed updating verification on documentId={}: {}", doc.getId(), ex.getMessage());
                }
            }
        }

        updateClaimStage(claim.getId(), "DOCUMENT", request.getDecision().name(), officerId, request.getRemarks());

        ReviewDecision decision = new ReviewDecision();
        decision.setClaimId(claim.getId());
        decision.setOfficerId(officerId);
        decision.setStage(ReviewStage.DOCUMENT_VERIFICATION);
        decision.setDecision(request.getDecision());
        decision.setRemarks(request.getRemarks());
        ReviewDecision saved = decisionRepository.save(decision);

        dashboardCacheService.invalidateDashboardCache();
        return reviewMapper.toDecisionResponse(saved);
    }

    @Override
    @Transactional
    public ReviewDecisionResponse approveOrRejectClaim(String claimIdOrNumber, String officerId, ApprovalDecisionRequest request) {
        if (request.getDecision() != ReviewDecisionType.APPROVED && request.getDecision() != ReviewDecisionType.REJECTED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REVIEW_DECISION",
                    "Final decision must be APPROVED or REJECTED.");
        }

        ClaimDto claim = fetchClaimOrThrow(claimIdOrNumber);
        if ("APPROVED".equals(claim.getApprovalStatus()) || "REJECTED".equals(claim.getApprovalStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Claim already has a final approval decision.");
        }

        if (request.getDecision() == ReviewDecisionType.REJECTED) {
            if (request.getRemarks() == null || request.getRemarks().isBlank()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "REMARKS_REQUIRED",
                        "Remarks are mandatory when rejecting a claim.");
            }
            recordClaimApproval(claim.getId(), "REJECTED", null, officerId, request.getRemarks());
            ReviewDecision rejected = saveDecision(claim.getId(), officerId, ReviewDecisionType.REJECTED,
                    null, request.getRemarks(), false);
            markAssignmentCompleted(claim.getId());
            dashboardCacheService.invalidateDashboardCache();
            return reviewMapper.toDecisionResponse(rejected);
        }

        // Verify policy and document stages are VERIFIED
        if (!"VERIFIED".equals(claim.getPolicyStatus()) || !"VERIFIED".equals(claim.getDocumentStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "REVIEW_STAGE_NOT_READY",
                    "Both policy and document verification must be VERIFIED before approval.");
        }

        BigDecimal approvedAmount = request.getApprovedAmount();
        if (approvedAmount == null || approvedAmount.compareTo(BigDecimal.ZERO) <= 0
                || approvedAmount.compareTo(claim.getRequestedAmount()) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_APPROVAL_AMOUNT",
                    "Approved amount must be positive and cannot exceed requested amount.");
        }

        PolicyDto policy = fetchPolicyOrThrow(claim.getPolicyId());
        if (policy.getAvailableCoverageAmount() == null
                || policy.getAvailableCoverageAmount().compareTo(approvedAmount) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INSUFFICIENT_COVERAGE",
                    "Approved amount exceeds available policy coverage.");
        }

        // Step 1: Deduct policy coverage safely (idempotent + row-locked)
        try {
            policyServiceClient.recordUsage(claim.getPolicyId(), Map.of(
                    "claimId", claim.getId(),
                    "approvedAmount", approvedAmount));
        } catch (FeignException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Could not reserve policy coverage; approval aborted safely.");
        }

        // Step 2: Update Claim Service approval status
        recordClaimApproval(claim.getId(), "APPROVED", approvedAmount, officerId, request.getRemarks());

        // Step 3: Call Payment Service (gracefully preserve approval if Payment Service is down)
        PaymentDto payment = null;
        boolean paymentPending = false;
        try {
            payment = initiatePaymentSafely(claim, approvedAmount);
        } catch (FeignException ex) {
            log.warn("Payment Service unavailable during approval of claimId={}; marking retry-required.",
                    claim.getId(), ex);
            paymentPending = true;
        }

        ReviewDecision saved = saveDecision(claim.getId(), officerId, ReviewDecisionType.APPROVED,
                approvedAmount, request.getRemarks(), paymentPending);
        markAssignmentCompleted(claim.getId());
        dashboardCacheService.invalidateDashboardCache();

        ReviewDecisionResponse response = reviewMapper.toDecisionResponse(saved);
        response.setPayment(payment);
        return response;
    }

    @Override
    @Transactional
    public ReviewDecisionResponse retryPaymentInitiation(String claimIdOrNumber, String officerId) {
        ClaimDto claim = fetchClaimOrThrow(claimIdOrNumber);
        ReviewDecision decision = decisionRepository
                .findTopByClaimIdAndStageAndDecisionOrderByCreatedAtDesc(
                        claim.getId(), ReviewStage.FINAL_APPROVAL, ReviewDecisionType.APPROVED)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "CLAIM_NOT_APPROVED",
                        "No approved decision exists for this claim."));

        try {
            PaymentDto payment = initiatePaymentSafely(claim, decision.getApprovedAmount());
            decision.setPaymentInitiationPending(false);
            ReviewDecision saved = decisionRepository.save(decision);
            ReviewDecisionResponse response = reviewMapper.toDecisionResponse(saved);
            response.setPayment(payment);
            return response;
        } catch (FeignException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Payment Service is still unavailable. Please retry shortly.");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReviewDecisionResponse> getReviewHistory(String claimIdOrNumber) {
        ClaimDto claim = fetchClaimOrThrow(claimIdOrNumber);
        return decisionRepository.findByClaimIdOrderByCreatedAtAsc(claim.getId()).stream()
                .map(reviewMapper::toDecisionResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReviewAssignmentResponse> getMyAssignments(String officerId) {
        return assignmentRepository.findByOfficerIdOrderByUpdatedAtDesc(officerId).stream()
                .map(reviewMapper::toAssignmentResponse)
                .toList();
    }

    @Override
    @Transactional
    public ReviewAssignmentResponse assignClaim(String claimIdOrNumber, String officerId) {
        ClaimDto claim = fetchClaimOrThrow(claimIdOrNumber);
        ReviewAssignment assignment = assignmentRepository.findByClaimId(claim.getId())
                .orElseGet(ReviewAssignment::new);
        assignment.setClaimId(claim.getId());
        assignment.setOfficerId(officerId);
        assignment.setAssignmentStatus(AssignmentStatus.ASSIGNED);
        ReviewAssignment saved = assignmentRepository.save(assignment);
        return reviewMapper.toAssignmentResponse(saved);
    }

    private PaymentDto initiatePaymentSafely(ClaimDto claim, BigDecimal approvedAmount) {
        Map<String, Object> paymentReq = new HashMap<>();
        paymentReq.put("claimId", claim.getId());
        paymentReq.put("claimNumber", claim.getClaimNumber());
        paymentReq.put("customerId", claim.getCustomerId());
        paymentReq.put("approvedAmount", approvedAmount);
        paymentReq.put("currency", "INR");
        // Deterministic idempotency key guarantees no duplicate payments on retries
        paymentReq.put("idempotencyKey", "PAY-INIT-" + claim.getId());
        return paymentServiceClient.createPayment(paymentReq);
    }

    private ClaimDto fetchClaimOrThrow(String claimIdOrNumber) {
        try {
            return claimServiceClient.getClaimInternal(claimIdOrNumber);
        } catch (FeignException.NotFound ex) {
            throw new ApiException(HttpStatus.NOT_FOUND, "CLAIM_NOT_FOUND",
                    "The requested claim does not exist.");
        } catch (FeignException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Claim Service is temporarily unavailable.");
        }
    }

    private PolicyDto fetchPolicyOrThrow(String policyId) {
        try {
            return policyServiceClient.getPolicyInternal(policyId);
        } catch (FeignException.NotFound ex) {
            throw new ApiException(HttpStatus.NOT_FOUND, "POLICY_NOT_FOUND",
                    "Associated policy was not found.");
        } catch (FeignException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Policy Service is temporarily unavailable.");
        }
    }

    private void updateClaimStage(String claimId, String stage, String newStatus, String officerId, String remarks) {
        try {
            Map<String, Object> body = new HashMap<>();
            body.put("stage", stage);
            body.put("newStatus", newStatus);
            body.put("changedBy", officerId);
            body.put("remarks", remarks != null ? remarks : "");
            claimServiceClient.updateStageStatus(claimId, body);
        } catch (FeignException.BadRequest ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Claim stage transition was rejected by Claim Service.");
        } catch (FeignException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Claim Service is temporarily unavailable.");
        }
    }

    private void recordClaimApproval(String claimId, String approvalStatus, BigDecimal approvedAmount,
                                     String officerId, String remarks) {
        try {
            Map<String, Object> body = new HashMap<>();
            body.put("approvalStatus", approvalStatus);
            body.put("approvedAmount", approvedAmount);
            body.put("officerId", officerId);
            body.put("remarks", remarks != null ? remarks : "");
            claimServiceClient.recordApproval(claimId, body);
        } catch (FeignException.BadRequest ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Approval update rejected by Claim Service.");
        } catch (FeignException ex) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Claim Service is temporarily unavailable.");
        }
    }

    private ReviewDecision saveDecision(String claimId, String officerId, ReviewDecisionType type,
                                        BigDecimal approvedAmount, String remarks, boolean paymentPending) {
        ReviewDecision decision = new ReviewDecision();
        decision.setClaimId(claimId);
        decision.setOfficerId(officerId);
        decision.setStage(ReviewStage.FINAL_APPROVAL);
        decision.setDecision(type);
        decision.setApprovedAmount(approvedAmount);
        decision.setRemarks(remarks);
        decision.setPaymentInitiationPending(paymentPending);
        return decisionRepository.save(decision);
    }

    private void markAssignmentCompleted(String claimId) {
        assignmentRepository.findByClaimId(claimId).ifPresent(assignment -> {
            assignment.setAssignmentStatus(AssignmentStatus.COMPLETED);
            assignmentRepository.save(assignment);
        });
    }
}
