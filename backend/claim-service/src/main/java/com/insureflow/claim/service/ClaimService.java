package com.insureflow.claim.service;

import com.insureflow.claim.dto.request.ApprovalUpdateRequest;
import com.insureflow.claim.dto.request.CreateClaimRequest;
import com.insureflow.claim.dto.request.PaymentStatusUpdateRequest;
import com.insureflow.claim.dto.request.StageStatusUpdateRequest;
import com.insureflow.claim.dto.response.ClaimResponse;
import com.insureflow.claim.dto.response.ClaimStatusHistoryResponse;
import com.insureflow.claim.dto.response.ClaimTrackingResponse;
import com.insureflow.claim.dto.response.OfficerDashboardSummaryResponse;
import com.insureflow.claim.dto.response.PagedResponse;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface ClaimService {

    ClaimResponse createClaim(String customerId, CreateClaimRequest request);

    ClaimResponse submitDraftClaim(String claimIdOrNumber, String customerId);

    ClaimResponse getClaim(String claimIdOrNumber, String requesterId, boolean privileged);

    ClaimResponse getClaimInternal(String claimIdOrNumber);

    PagedResponse<ClaimResponse> getCustomerClaims(String customerId, Pageable pageable);

    ClaimTrackingResponse getTracking(String claimIdOrNumber, String requesterId, boolean privileged);

    List<ClaimStatusHistoryResponse> getStatusHistory(String claimIdOrNumber);

    PagedResponse<ClaimResponse> getPendingClaims(Pageable pageable);

    OfficerDashboardSummaryResponse getDashboardSummary();

    ClaimResponse updateStageStatus(String claimIdOrNumber, StageStatusUpdateRequest request);

    ClaimResponse recordApproval(String claimIdOrNumber, ApprovalUpdateRequest request);

    ClaimResponse updatePaymentStatus(String claimIdOrNumber, PaymentStatusUpdateRequest request);

    ClaimResponse notifyDocumentsUploaded(String claimIdOrNumber, String customerId);
}
