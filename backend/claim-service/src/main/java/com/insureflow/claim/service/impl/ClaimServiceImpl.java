package com.insureflow.claim.service.impl;

import com.insureflow.claim.client.PolicyServiceClient;
import com.insureflow.claim.dto.request.ApprovalUpdateRequest;
import com.insureflow.claim.dto.request.CreateClaimRequest;
import com.insureflow.claim.dto.request.PaymentStatusUpdateRequest;
import com.insureflow.claim.dto.request.StageStatusUpdateRequest;
import com.insureflow.claim.dto.response.ClaimResponse;
import com.insureflow.claim.dto.response.ClaimStatusHistoryResponse;
import com.insureflow.claim.dto.response.ClaimTrackingResponse;
import com.insureflow.claim.dto.response.OfficerDashboardSummaryResponse;
import com.insureflow.claim.dto.response.PagedResponse;
import com.insureflow.claim.dto.response.PolicyEligibilityDto;
import com.insureflow.claim.entity.Claim;
import com.insureflow.claim.entity.ClaimStatusHistory;
import com.insureflow.claim.enums.ApprovalStatus;
import com.insureflow.claim.enums.ClaimStage;
import com.insureflow.claim.enums.DocumentStatus;
import com.insureflow.claim.enums.IncidentType;
import com.insureflow.claim.enums.OverallStatus;
import com.insureflow.claim.enums.PaymentStatus;
import com.insureflow.claim.enums.PolicyStatus;
import com.insureflow.claim.exception.ApiException;
import com.insureflow.claim.mapper.ClaimMapper;
import com.insureflow.claim.repository.ClaimRepository;
import com.insureflow.claim.repository.ClaimStatusHistoryRepository;
import com.insureflow.claim.service.ClaimService;
import com.insureflow.claim.validation.ClaimStateValidator;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Year;
import java.util.List;

// Owns claim creation, lifecycle state transitions, status history, and customer tracking views.
@Service
public class ClaimServiceImpl implements ClaimService {

    private static final Logger log = LoggerFactory.getLogger(ClaimServiceImpl.class);

    private static final List<OverallStatus> ACTIVE_REVIEW_STATUSES = List.of(
            OverallStatus.SUBMITTED,
            OverallStatus.IN_REVIEW,
            OverallStatus.MORE_INFO_REQUIRED
    );

    private static final List<OverallStatus> EXCLUDED_FROM_QUEUE = List.of(
            OverallStatus.DRAFT,
            OverallStatus.REJECTED,
            OverallStatus.SETTLED
    );

    private final ClaimRepository claimRepository;
    private final ClaimStatusHistoryRepository historyRepository;
    private final PolicyServiceClient policyServiceClient;
    private final ClaimStateValidator stateValidator;
    private final ClaimMapper claimMapper;

    public ClaimServiceImpl(ClaimRepository claimRepository,
                            ClaimStatusHistoryRepository historyRepository,
                            PolicyServiceClient policyServiceClient,
                            ClaimStateValidator stateValidator,
                            ClaimMapper claimMapper) {
        this.claimRepository = claimRepository;
        this.historyRepository = historyRepository;
        this.policyServiceClient = policyServiceClient;
        this.stateValidator = stateValidator;
        this.claimMapper = claimMapper;
    }

    @Override
    @Transactional
    public ClaimResponse createClaim(String customerId, CreateClaimRequest request) {
        IncidentType effectiveType = request.getIncidentType() != null
                ? request.getIncidentType()
                : IncidentType.ACCIDENT;
        request.setIncidentType(effectiveType);

        // Call Policy Service via OpenFeign to verify policy ownership, incident date, and coverage
        PolicyEligibilityDto eligibility = checkPolicyEligibility(customerId, request);

        Long seq = claimRepository.nextClaimSequence();
        String claimNumber = String.format("CLM-%d-%06d", Year.now().getValue(), seq);

        Claim claim = new Claim();
        claim.setClaimNumber(claimNumber);
        claim.setCustomerId(customerId);
        claim.setPolicyId(eligibility.getPolicyId() != null ? eligibility.getPolicyId() : request.getPolicyId().trim());
        claim.setIncidentDate(request.getIncidentDate());
        claim.setIncidentType(request.getIncidentType());
        claim.setIncidentDescription(request.getIncidentDescription().trim());
        claim.setRequestedAmount(request.getRequestedAmount());

        // Initialize all four customer tracking stages
        claim.setOverallStatus(request.isDraft() ? OverallStatus.DRAFT : OverallStatus.SUBMITTED);
        claim.setPolicyStatus(PolicyStatus.PENDING);
        claim.setDocumentStatus(DocumentStatus.PENDING);
        claim.setApprovalStatus(ApprovalStatus.PENDING);
        claim.setPaymentStatus(PaymentStatus.LOCKED);

        Claim saved = claimRepository.save(claim);
        recordHistory(saved.getId(), ClaimStage.POLICY, "NONE",
                saved.getOverallStatus().name(), customerId,
                request.isDraft() ? "Claim saved as draft." : "Claim submitted for review.");

        log.info("Created claim claimNumber={} customerId={} overallStatus={}",
                saved.getClaimNumber(), customerId, saved.getOverallStatus());
        return claimMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public ClaimResponse submitDraftClaim(String claimIdOrNumber, String customerId) {
        Claim claim = findClaimOrThrow(claimIdOrNumber);
        if (!claim.getCustomerId().equals(customerId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You do not have permission to submit this claim.");
        }
        if (claim.getOverallStatus() != OverallStatus.DRAFT) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CLAIM_STATE",
                    "Only DRAFT claims can be submitted.");
        }

        CreateClaimRequest recheck = new CreateClaimRequest();
        recheck.setPolicyId(claim.getPolicyId());
        recheck.setIncidentDate(claim.getIncidentDate());
        recheck.setIncidentType(claim.getIncidentType());
        recheck.setRequestedAmount(claim.getRequestedAmount());
        checkPolicyEligibility(customerId, recheck);

        claim.setOverallStatus(OverallStatus.SUBMITTED);
        Claim saved = claimRepository.save(claim);
        recordHistory(saved.getId(), ClaimStage.POLICY, OverallStatus.DRAFT.name(),
                OverallStatus.SUBMITTED.name(), customerId, "Draft claim submitted.");
        return claimMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ClaimResponse getClaim(String claimIdOrNumber, String requesterId, boolean privileged) {
        Claim claim = findClaimOrThrow(claimIdOrNumber);
        if (!privileged && !claim.getCustomerId().equals(requesterId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You are not authorized to view this claim.");
        }
        return claimMapper.toResponse(claim);
    }

    @Override
    @Transactional(readOnly = true)
    public ClaimResponse getClaimInternal(String claimIdOrNumber) {
        return claimMapper.toResponse(findClaimOrThrow(claimIdOrNumber));
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ClaimResponse> getCustomerClaims(String customerId, Pageable pageable) {
        Page<Claim> page = claimRepository.findByCustomerId(customerId, pageable);
        List<ClaimResponse> content = page.getContent().stream().map(claimMapper::toResponse).toList();
        return new PagedResponse<>(content, page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages(), page.isLast());
    }

    @Override
    @Transactional(readOnly = true)
    public ClaimTrackingResponse getTracking(String claimIdOrNumber, String requesterId, boolean privileged) {
        Claim claim = findClaimOrThrow(claimIdOrNumber);
        if (!privileged && !claim.getCustomerId().equals(requesterId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You are not authorized to track this claim.");
        }
        return claimMapper.toTrackingResponse(claim);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ClaimStatusHistoryResponse> getStatusHistory(String claimIdOrNumber) {
        Claim claim = findClaimOrThrow(claimIdOrNumber);
        return historyRepository.findByClaimIdOrderByCreatedAtAsc(claim.getId()).stream()
                .map(claimMapper::toHistoryResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ClaimResponse> getPendingClaims(Pageable pageable) {
        Page<Claim> page = claimRepository.findByOverallStatusIn(ACTIVE_REVIEW_STATUSES, pageable);
        List<ClaimResponse> content = page.getContent().stream().map(claimMapper::toResponse).toList();
        return new PagedResponse<>(content, page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages(), page.isLast());
    }

    @Override
    @Transactional(readOnly = true)
    public OfficerDashboardSummaryResponse getDashboardSummary() {
        OfficerDashboardSummaryResponse summary = new OfficerDashboardSummaryResponse();
        summary.setPendingClaimsCount(claimRepository.countByOverallStatusIn(ACTIVE_REVIEW_STATUSES));
        summary.setPolicyPendingCount(claimRepository.countByPolicyStatusAndOverallStatusNotIn(
                PolicyStatus.PENDING, EXCLUDED_FROM_QUEUE));
        summary.setDocumentPendingCount(claimRepository.countByDocumentStatusInAndOverallStatusNotIn(
                List.of(DocumentStatus.PENDING, DocumentStatus.MORE_DOCUMENTS_REQUIRED), EXCLUDED_FROM_QUEUE));
        summary.setApprovalPendingCount(claimRepository.countByApprovalStatusInAndOverallStatusNotIn(
                List.of(ApprovalStatus.PENDING, ApprovalStatus.UNDER_REVIEW), EXCLUDED_FROM_QUEUE));
        return summary;
    }

    @Override
    @Transactional
    public ClaimResponse updateStageStatus(String claimIdOrNumber, StageStatusUpdateRequest request) {
        Claim claim = findClaimOrThrow(claimIdOrNumber);

        switch (request.getStage()) {
            case POLICY -> {
                PolicyStatus target = parseEnum(PolicyStatus.class, request.getNewStatus(), "INVALID_POLICY_STATUS");
                stateValidator.validatePolicyTransition(claim, target);
                String oldStatus = claim.getPolicyStatus().name();
                claim.setPolicyStatus(target);
                claim.setPolicyRemarks(request.getRemarks());
                if (target == PolicyStatus.REJECTED) {
                    claim.setOverallStatus(OverallStatus.REJECTED);
                    claim.setApprovalStatus(ApprovalStatus.REJECTED);
                } else {
                    claim.setOverallStatus(OverallStatus.IN_REVIEW);
                }
                recordHistory(claim.getId(), ClaimStage.POLICY, oldStatus, target.name(),
                        request.getChangedBy(), request.getRemarks());
            }
            case DOCUMENT -> {
                DocumentStatus target = parseEnum(DocumentStatus.class, request.getNewStatus(), "INVALID_DOCUMENT_STATUS");
                stateValidator.validateDocumentTransition(claim, target);
                String oldStatus = claim.getDocumentStatus().name();
                claim.setDocumentStatus(target);
                claim.setDocumentRemarks(request.getRemarks());
                if (target == DocumentStatus.MORE_DOCUMENTS_REQUIRED) {
                    claim.setOverallStatus(OverallStatus.MORE_INFO_REQUIRED);
                } else if (target == DocumentStatus.REJECTED) {
                    claim.setOverallStatus(OverallStatus.REJECTED);
                    claim.setApprovalStatus(ApprovalStatus.REJECTED);
                } else {
                    claim.setOverallStatus(OverallStatus.IN_REVIEW);
                    if (claim.getPolicyStatus() == PolicyStatus.VERIFIED
                            && target == DocumentStatus.VERIFIED
                            && claim.getApprovalStatus() == ApprovalStatus.PENDING) {
                        claim.setApprovalStatus(ApprovalStatus.UNDER_REVIEW);
                    }
                }
                recordHistory(claim.getId(), ClaimStage.DOCUMENT, oldStatus, target.name(),
                        request.getChangedBy(), request.getRemarks());
            }
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "UNSUPPORTED_STAGE_UPDATE",
                    "Use dedicated approval or payment endpoints for stage: " + request.getStage());
        }

        return claimMapper.toResponse(claimRepository.save(claim));
    }

    @Override
    @Transactional
    public ClaimResponse recordApproval(String claimIdOrNumber, ApprovalUpdateRequest request) {
        Claim claim = findClaimOrThrow(claimIdOrNumber);
        stateValidator.validateApprovalTransition(claim, request.getApprovalStatus(), request.getApprovedAmount());

        String oldStatus = claim.getApprovalStatus().name();
        claim.setApprovalStatus(request.getApprovalStatus());
        claim.setApprovalRemarks(request.getRemarks());

        if (request.getApprovalStatus() == ApprovalStatus.APPROVED) {
            claim.setApprovedAmount(request.getApprovedAmount());
            claim.setPaymentStatus(PaymentStatus.READY);
            claim.setOverallStatus(OverallStatus.APPROVED);
        } else if (request.getApprovalStatus() == ApprovalStatus.REJECTED) {
            claim.setOverallStatus(OverallStatus.REJECTED);
        }

        Claim saved = claimRepository.save(claim);
        recordHistory(saved.getId(), ClaimStage.APPROVAL, oldStatus,
                request.getApprovalStatus().name(), request.getOfficerId(), request.getRemarks());
        return claimMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public ClaimResponse updatePaymentStatus(String claimIdOrNumber, PaymentStatusUpdateRequest request) {
        Claim claim = findClaimOrThrow(claimIdOrNumber);
        stateValidator.validatePaymentTransition(claim, request.getPaymentStatus());

        String oldStatus = claim.getPaymentStatus().name();
        claim.setPaymentStatus(request.getPaymentStatus());
        if (request.getPaymentReference() != null && !request.getPaymentReference().isBlank()) {
            claim.setPaymentReference(request.getPaymentReference());
        }

        if (request.getPaymentStatus() == PaymentStatus.PROCESSING || request.getPaymentStatus() == PaymentStatus.FAILED) {
            claim.setOverallStatus(OverallStatus.PAYMENT_PENDING);
        } else if (request.getPaymentStatus() == PaymentStatus.COMPLETED) {
            claim.setOverallStatus(OverallStatus.SETTLED);
        }

        Claim saved = claimRepository.save(claim);
        recordHistory(saved.getId(), ClaimStage.PAYMENT, oldStatus,
                request.getPaymentStatus().name(), request.getUpdatedBy(), request.getRemarks());
        return claimMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public ClaimResponse notifyDocumentsUploaded(String claimIdOrNumber, String customerId) {
        Claim claim = findClaimOrThrow(claimIdOrNumber);
        if (!claim.getCustomerId().equals(customerId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                    "You cannot upload documents for another customer's claim.");
        }
        // When an officer requested additional documents, uploading moves document stage back to PENDING review
        if (claim.getDocumentStatus() == DocumentStatus.MORE_DOCUMENTS_REQUIRED) {
            claim.setDocumentStatus(DocumentStatus.PENDING);
            claim.setOverallStatus(OverallStatus.IN_REVIEW);
            recordHistory(claim.getId(), ClaimStage.DOCUMENT,
                    DocumentStatus.MORE_DOCUMENTS_REQUIRED.name(),
                    DocumentStatus.PENDING.name(),
                    customerId,
                    "Customer uploaded additional requested documents.");
            claim = claimRepository.save(claim);
        }
        return claimMapper.toResponse(claim);
    }

    private PolicyEligibilityDto checkPolicyEligibility(String customerId, CreateClaimRequest request) {
        try {
            PolicyEligibilityDto eligibility = policyServiceClient.checkEligibility(
                    request.getPolicyId().trim(),
                    customerId,
                    request.getIncidentDate(),
                    request.getIncidentType(),
                    request.getRequestedAmount());

            if (eligibility == null || !eligibility.isEligible()) {
                String code = eligibility != null && eligibility.getReasonCode() != null
                        ? eligibility.getReasonCode()
                        : "POLICY_NOT_ELIGIBLE";
                String msg = eligibility != null && eligibility.getMessage() != null
                        ? eligibility.getMessage()
                        : "Policy is not eligible for this claim.";
                throw new ApiException(HttpStatus.BAD_REQUEST, code, msg);
            }
            return eligibility;
        } catch (FeignException ex) {
            log.error("Policy service call failed status={}: {}", ex.status(), ex.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EXTERNAL_SERVICE_UNAVAILABLE",
                    "Policy Service is temporarily unavailable. Please try again.");
        }
    }

    private Claim findClaimOrThrow(String claimIdOrNumber) {
        return claimRepository.findById(claimIdOrNumber.trim())
                .or(() -> claimRepository.findByClaimNumberIgnoreCase(claimIdOrNumber.trim()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CLAIM_NOT_FOUND",
                        "The requested claim does not exist."));
    }

    private void recordHistory(String claimId, ClaimStage stage, String oldStatus,
                               String newStatus, String changedBy, String remarks) {
        ClaimStatusHistory history = new ClaimStatusHistory();
        history.setClaimId(claimId);
        history.setStage(stage);
        history.setOldStatus(oldStatus);
        history.setNewStatus(newStatus);
        history.setChangedBy(changedBy);
        history.setRemarks(remarks);
        historyRepository.save(history);
    }

    private <E extends Enum<E>> E parseEnum(Class<E> enumType, String value, String errorCode) {
        try {
            return Enum.valueOf(enumType, value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, errorCode, "Invalid status value: " + value);
        }
    }
}
